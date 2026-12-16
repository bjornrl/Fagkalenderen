-- Send a message to the admin's private Google Chat space: select public.notify_admin('...');
create function public.notify_admin(message text) returns bigint
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://rtxyqgtfafbftpsimdgz.supabase.co/functions/v1/admin-notify',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-digest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'weekly_digest_secret')
    ),
    body := jsonb_build_object('text', message),
    timeout_milliseconds := 15000
  )
$$;
revoke all on function public.notify_admin(text) from public, anon, authenticated;
