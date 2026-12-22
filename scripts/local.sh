#!/bin/sh
set -eu

# The isolated macOS runtime is optional. Other machines use Docker and Supabase on PATH.
if [ -f "$HOME/.local/share/echo-runtime/environment" ]; then
  . "$HOME/.local/share/echo-runtime/environment"
  if ! docker info >/dev/null 2>&1; then
    colima start --activate=false
  fi
fi

docker info >/dev/null
if ! docker network inspect echo-loopback >/dev/null 2>&1; then
  docker network create -o com.docker.network.bridge.host_binding_ipv4=127.0.0.1 echo-loopback >/dev/null
fi

if ! supabase status >/dev/null 2>&1; then
  supabase start --network-id echo-loopback -x studio,postgres-meta,edge-runtime,logflare,vector,supavisor,imgproxy >/dev/null
fi
supabase migration up --local

if [ ! -f .env.local ]; then
  supabase status -o env | sed -n -e 's/^API_URL=/VITE_SUPABASE_URL=/p' -e 's/^PUBLISHABLE_KEY=/VITE_SUPABASE_PUBLISHABLE_KEY=/p' > .env.local
fi

exec npm run dev -- --host 127.0.0.1 --strictPort
