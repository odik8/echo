alter table public.chat_members add column pinned boolean not null default false;
alter table public.messages
 add column reactions jsonb not null default '{}'::jsonb,
 add column attachment text,
 add constraint attachment_path check (
  attachment is null or attachment ~ ('^'||chat_id::text||'/'||sender_id::text||'/'||client_id::text||'\.(jpg|png|webp|pdf|txt|webm|m4a|ogg)$')
 );
grant insert (attachment) on public.messages to authenticated;
create index message_text_search on public.messages using gin (content extensions.gin_trgm_ops) where deleted_at is null;

create function public.create_group(group_name text,participants uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare target uuid; me uuid := auth.uid();
begin
 if me is null or coalesce(char_length(trim(group_name)),0) not between 1 and 60
    or coalesce(cardinality(participants),0) not between 2 and 49 then
    raise exception 'Invalid group';
 end if;
 insert into public.chats(type,title) values('group',trim(group_name)) returning id into target;
 insert into public.chat_members(chat_id,user_id,role) values(target,me,'owner');
 -- The primary key also rejects duplicates and invitations to oneself.
 insert into public.chat_members(chat_id,user_id)
 select target,participant from unnest(participants) participant;
 return target;
end $$;

create function public.pin_chat(target uuid, enabled boolean) returns void
language sql security definer set search_path = '' as $$
 update public.chat_members set pinned=enabled where chat_id=target and user_id=auth.uid()
$$;

create function public.react_to_message(target uuid,emoji text) returns public.messages
language plpgsql security definer set search_path = '' as $$
declare result public.messages; me text := auth.uid()::text;
begin
 if emoji is null or emoji not in ('👍','❤️','😂','🔥','👏') then raise exception 'Invalid reaction'; end if;
 update public.messages set reactions=case when reactions->>me=emoji then reactions-me
  else jsonb_set(reactions,array[me],to_jsonb(emoji)) end
 where id=target and deleted_at is null and private.is_member(chat_id) returning * into result;
 if not found then raise exception 'Message unavailable'; end if;
 return result;
end $$;

drop function public.dialogs();
create function public.dialogs() returns table(
 id uuid, title text, participants jsonb, latest jsonb, unread bigint, peer_read_at timestamptz, last_read_at timestamptz, pinned boolean
) language sql stable security invoker set search_path = '' as $$
 select c.id,c.title,peers.participants,to_jsonb(last_msg),
   (select count(*) from public.messages s where s.chat_id=c.id and s.sender_id<>auth.uid()
      and s.deleted_at is null and s.created_at>coalesce(m.last_read_at,'-infinity')),
   peers.read_at,m.last_read_at,m.pinned
 from public.chat_members m join public.chats c on c.id=m.chat_id
 join lateral (
   select jsonb_agg(to_jsonb(p) order by p.display_name,p.id) as participants,
     case when count(other.last_read_at)=count(*) then min(other.last_read_at) end as read_at
   from public.chat_members other join public.profiles p on p.id=other.user_id
   where other.chat_id=c.id and other.user_id<>m.user_id
 ) peers on peers.participants is not null
 left join lateral (select * from public.messages where chat_id=c.id order by created_at desc,id desc limit 1) last_msg on true
 where m.user_id=auth.uid()
 order by m.pinned desc,coalesce(last_msg.created_at,c.created_at) desc,c.id
$$;
revoke execute on function public.dialogs,public.create_group,public.pin_chat,public.react_to_message from public,anon;
grant execute on function public.dialogs,public.create_group,public.pin_chat,public.react_to_message to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('attachments','attachments',false,5242880,array[
 'image/jpeg','image/png','image/webp','application/pdf','text/plain','audio/ogg','audio/webm','audio/mp4'
]);
create policy attachments_insert on storage.objects for insert to authenticated
 with check (bucket_id='attachments' and (storage.foldername(name))[2]=auth.uid()::text
 and exists(select from public.chat_members cm where cm.chat_id::text=(storage.foldername(name))[1] and cm.user_id=auth.uid()));
create policy attachments_read on storage.objects for select to authenticated
 using (bucket_id='attachments' and exists(
 select from public.messages s where s.attachment=name and s.deleted_at is null
 ));
create unique index message_file on public.messages(attachment) where attachment is not null;
