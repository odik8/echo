create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  avatar_url text,
  bio text not null default '' check (char_length(bio) <= 300),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint avatar_path check (avatar_url ~ ('^' || id::text || '/[0-9a-f-]{36}\.webp$'))
);
create extension if not exists pg_trgm with schema extensions;
create index profiles_name_trgm on public.profiles using gin (display_name extensions.gin_trgm_ops);
create index profiles_username_trgm on public.profiles using gin (username extensions.gin_trgm_ops);

create table public.chats (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'private' check (type in ('private','group')),
  title text,
  created_at timestamptz not null default now(),
  private_pair uuid[] unique,
  check ((type='group' and private_pair is null) or
    (type='private' and private_pair is not null and cardinality(private_pair)=2
      and private_pair[1] < private_pair[2]))
);
create table public.chat_members (
  chat_id uuid references public.chats on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (chat_id,user_id)
);
create index user_chats on public.chat_members(user_id,chat_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null,
  chat_id uuid not null references public.chats on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles on delete cascade,
  content text not null check (char_length(content)<=4000),
  reply_to_id uuid,
  created_at timestamptz not null default clock_timestamp(),
  edited_at timestamptz,
  deleted_at timestamptz,
  unique (sender_id,client_id),
  unique (chat_id,id),
  foreign key (chat_id,reply_to_id) references public.messages(chat_id,id) on delete cascade,
  check ((deleted_at is null and content ~ '[^[:space:]]') or (deleted_at is not null and content=''))
);
create index chat_history on public.messages(chat_id,created_at desc,id desc);
create index message_replies on public.messages(chat_id,reply_to_id);

alter table public.profiles enable row level security;
alter table public.chats enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;
revoke all on public.profiles,public.chats,public.chat_members,public.messages from anon,authenticated;
grant select on public.profiles,public.chats,public.chat_members,public.messages to authenticated;
grant insert (username,display_name), update (avatar_url,bio,display_name) on public.profiles to authenticated;
grant insert (client_id,chat_id,content,reply_to_id) on public.messages to authenticated;

-- The helper bypasses recursive membership policies, and can only check the caller.
create function private.is_member(target uuid) returns boolean
stable language sql security definer set search_path = '' as $$
 select exists(select from public.chat_members where chat_id=target and user_id=auth.uid())
$$;
revoke execute on function private.is_member from public,anon;
grant execute on function private.is_member to authenticated;
create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_create on public.profiles for insert to authenticated with check (id=(select auth.uid()));
create policy profiles_edit on public.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));
create policy chats_read on public.chats for select to authenticated using (private.is_member(id));
create policy members_read on public.chat_members for select to authenticated using (private.is_member(chat_id));
create policy messages_read on public.messages for select to authenticated using (private.is_member(chat_id));
create policy messages_send on public.messages for insert to authenticated
 with check (sender_id=(select auth.uid()) and private.is_member(chat_id) and deleted_at is null);

create function public.open_dialog(peer uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); target uuid; pair uuid[];
begin
 if me is null or peer is null or me=peer then raise exception 'Invalid peer'; end if;
 pair := array[least(me,peer),greatest(me,peer)];
 insert into public.chats (private_pair) values (pair)
 on conflict(private_pair) do nothing returning id into target;
 if target is null then
   select id into target from public.chats where private_pair=pair;
 else
   insert into public.chat_members(chat_id,user_id) values (target,me),(target,peer);
 end if;
 return target;
end $$;

create function public.change_message(target uuid, body text) returns public.messages
language plpgsql security definer set search_path = '' as $$
declare result public.messages;
begin
 update public.messages set content=coalesce(body,''),
   deleted_at=case when body is null then clock_timestamp() end,
   edited_at=case when body is not null then clock_timestamp() else edited_at end
 where id=target and sender_id=auth.uid() and deleted_at is null and private.is_member(chat_id)
 returning * into result;
 if not found then raise exception 'Message unavailable'; end if;
 return result;
end $$;

create function public.mark_read(target uuid) returns void
language sql security definer set search_path = '' as $$
 update public.chat_members m set last_read_at=s.created_at from public.messages s
 where s.id=target and m.chat_id=s.chat_id and m.user_id=auth.uid()
 and (m.last_read_at is null or m.last_read_at<s.created_at)
$$;
create function public.touch_profile() returns void
language sql security definer set search_path = '' as $$
 update public.profiles set last_seen_at=now() where id=auth.uid()
$$;

create function public.find_people(term text) returns setof public.profiles
language sql stable security invoker set search_path = '' as $$
 select * from public.profiles where id<>auth.uid() and length(trim(term)) between 1 and 60
 and (username ilike '%' || regexp_replace(term,'([%_\\])','\\\1','g') || '%'
 or display_name ilike '%' || regexp_replace(term,'([%_\\])','\\\1','g') || '%')
 order by username=lower(term) desc,username limit 30
$$;

create function public.dialogs() returns table(
 id uuid, peer jsonb, latest jsonb, unread bigint, peer_read_at timestamptz, last_read_at timestamptz
) language sql stable security invoker set search_path = '' as $$
 select c.id,to_jsonb(p),to_jsonb(last_msg),
   (select count(*) from public.messages s where s.chat_id=c.id and s.sender_id<>auth.uid()
      and s.deleted_at is null and s.created_at>coalesce(m.last_read_at,'-infinity')),
   other.last_read_at,m.last_read_at
 from public.chat_members m join public.chats c on c.id=m.chat_id
 join public.chat_members other on other.chat_id=c.id and other.user_id<>m.user_id
 join public.profiles p on p.id=other.user_id
 left join lateral (select * from public.messages where chat_id=c.id order by created_at desc,id desc limit 1) last_msg on true
 where m.user_id=auth.uid() and c.type='private'
 order by coalesce(last_msg.created_at,c.created_at) desc,c.id
$$;
revoke execute on function public.open_dialog,public.change_message,public.mark_read,public.touch_profile,public.find_people,public.dialogs from public,anon;
grant execute on function public.open_dialog,public.change_message,public.mark_read,public.touch_profile,public.find_people,public.dialogs to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',true,5242880,array['image/webp']);
create policy avatar_insert on storage.objects for insert to authenticated
 with check (bucket_id='avatars' and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.webp$'));
create policy avatar_read on storage.objects for select to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy avatar_remove on storage.objects for delete to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);

alter publication supabase_realtime add table public.messages,public.chat_members,public.profiles;
-- Presence is shared between signed-in accounts. Typing events stay inside a dialog.
create function private.channel_allowed(topic text, kind text) returns boolean
language sql stable security definer set search_path = '' as $$
 select (kind='presence' and topic='online') or
 (kind='broadcast' and exists(select from public.chat_members where user_id=auth.uid() and 'typing:'||chat_id::text=topic))
$$;
revoke execute on function private.channel_allowed from public,anon;
grant execute on function private.channel_allowed to authenticated;
create policy channels_read on realtime.messages for select to authenticated using (private.channel_allowed((select realtime.topic()),extension::text));
create policy channels_send on realtime.messages for insert to authenticated with check (private.channel_allowed((select realtime.topic()),extension::text));
