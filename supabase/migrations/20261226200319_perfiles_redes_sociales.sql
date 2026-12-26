alter table public.profiles
  add column instagram_url text,
  add column tiktok_url text,
  add column x_url text,
  add column youtube_url text,
  add constraint profiles_instagram_url_format
    check (instagram_url ~ '^https://instagram[.]com/[A-Za-z0-9._]{1,30}$'),
  add constraint profiles_tiktok_url_format
    check (tiktok_url ~ '^https://tiktok[.]com/@[A-Za-z0-9._]{1,24}$'),
  add constraint profiles_x_url_format
    check (x_url ~ '^https://x[.]com/[A-Za-z0-9_]{1,15}$'),
  add constraint profiles_youtube_url_format
    check (
      length(youtube_url) <= 240 and
      youtube_url ~ '^https://youtube[.]com/(@([A-Za-z0-9_.-]|%[A-Fa-f0-9]{2}){1,120}|channel/[A-Za-z0-9_-]+|(c|user)/[A-Za-z0-9_.-]+)$'
    );
