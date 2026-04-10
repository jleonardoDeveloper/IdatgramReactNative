-- ============================================================
-- Idatgram — Supabase Schema
-- Run this in the Supabase SQL Editor:
--   https://app.supabase.com/project/_/sql
-- ============================================================

-- ── profiles (linked to auth.users) ──────────────────────────
create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  username         text unique not null,
  email            text unique not null,
  display_name     text not null default '',
  bio              text not null default '',
  profile_image_url text not null default '',
  followers_count  integer not null default 0,
  following_count  integer not null default 0,
  posts_count      integer not null default 0,
  is_verified      boolean not null default false,
  is_private       boolean not null default false,
  website          text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Trigger: auto-create a basic profile row on new auth user signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, username, email, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── posts ─────────────────────────────────────────────────────
create table if not exists public.posts (
  id              text primary key,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  caption         text not null default '',
  image_url       text not null default '',
  likes_count     integer not null default 0,
  comments_count  integer not null default 0,
  location        text not null default '',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ── comments ──────────────────────────────────────────────────
create table if not exists public.comments (
  id                text primary key,
  post_id           text not null references public.posts(id) on delete cascade,
  user_id           uuid not null references public.profiles(id) on delete cascade,
  text              text not null,
  likes_count       integer not null default 0,
  replies_count     integer not null default 0,
  parent_comment_id text references public.comments(id) on delete cascade,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ── stories ───────────────────────────────────────────────────
create table if not exists public.stories (
  id               text primary key,
  user_id          uuid not null references public.profiles(id) on delete cascade,
  image_url        text not null default '',
  text             text not null default '',
  background_color text not null default '#000000',
  text_color       text not null default '#ffffff',
  views_count      integer not null default 0,
  expires_at       timestamptz not null,
  created_at       timestamptz not null default now()
);

-- ── post_likes ────────────────────────────────────────────────
create table if not exists public.post_likes (
  post_id    text not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ── comment_likes ─────────────────────────────────────────────
create table if not exists public.comment_likes (
  comment_id text not null references public.comments(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

-- ── saved_posts ───────────────────────────────────────────────
create table if not exists public.saved_posts (
  post_id    text not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ── user_follows ──────────────────────────────────────────────
create table if not exists public.user_follows (
  follower_id  uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (follower_id, following_id)
);

-- ── story_views ───────────────────────────────────────────────
create table if not exists public.story_views (
  story_id   text not null references public.stories(id) on delete cascade,
  viewer_id  uuid not null references public.profiles(id) on delete cascade,
  viewed_at  timestamptz not null default now(),
  primary key (story_id, viewer_id)
);

-- ── notifications ─────────────────────────────────────────────
create table if not exists public.notifications (
  id           text primary key,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  type         text not null check (type in ('like','comment','follow','mention')),
  from_user_id uuid references public.profiles(id) on delete set null,
  post_id      text references public.posts(id) on delete cascade,
  comment_id   text references public.comments(id) on delete cascade,
  text         text not null default '',
  is_read      boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ── Helper RPCs ───────────────────────────────────────────────
create or replace function public.increment_posts_count(p_user_id uuid)
returns void language sql security definer as $$
  update public.profiles
  set posts_count = posts_count + 1
  where id = p_user_id;
$$;

-- ── Storage buckets ───────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('posts', 'posts', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- ── Row Level Security ────────────────────────────────────────
alter table public.profiles     enable row level security;
alter table public.posts        enable row level security;
alter table public.comments     enable row level security;
alter table public.stories      enable row level security;
alter table public.post_likes   enable row level security;
alter table public.comment_likes enable row level security;
alter table public.saved_posts  enable row level security;
alter table public.user_follows enable row level security;
alter table public.story_views  enable row level security;
alter table public.notifications enable row level security;

-- profiles
create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- posts
create policy "Posts are viewable by everyone"
  on public.posts for select using (true);
create policy "Authenticated users can create posts"
  on public.posts for insert with check (auth.uid() = user_id);
create policy "Users can update own posts"
  on public.posts for update using (auth.uid() = user_id);
create policy "Users can delete own posts"
  on public.posts for delete using (auth.uid() = user_id);

-- comments
create policy "Comments are viewable by everyone"
  on public.comments for select using (true);
create policy "Authenticated users can create comments"
  on public.comments for insert with check (auth.role() = 'authenticated');
create policy "Users can delete own comments"
  on public.comments for delete using (auth.uid() = user_id);

-- stories
create policy "Stories are viewable by everyone"
  on public.stories for select using (true);
create policy "Authenticated users can create stories"
  on public.stories for insert with check (auth.uid() = user_id);
create policy "Users can delete own stories"
  on public.stories for delete using (auth.uid() = user_id);

-- post_likes
create policy "Post likes are viewable by everyone"
  on public.post_likes for select using (true);
create policy "Authenticated users can like posts"
  on public.post_likes for insert with check (auth.uid() = user_id);
create policy "Users can unlike own likes"
  on public.post_likes for delete using (auth.uid() = user_id);

-- comment_likes
create policy "Comment likes are viewable by everyone"
  on public.comment_likes for select using (true);
create policy "Authenticated users can like comments"
  on public.comment_likes for insert with check (auth.uid() = user_id);
create policy "Users can remove own comment likes"
  on public.comment_likes for delete using (auth.uid() = user_id);

-- saved_posts
create policy "Users can view own saved posts"
  on public.saved_posts for select using (auth.uid() = user_id);
create policy "Authenticated users can save posts"
  on public.saved_posts for insert with check (auth.uid() = user_id);
create policy "Users can unsave own posts"
  on public.saved_posts for delete using (auth.uid() = user_id);

-- user_follows
create policy "Follows are viewable by everyone"
  on public.user_follows for select using (true);
create policy "Authenticated users can follow"
  on public.user_follows for insert with check (auth.uid() = follower_id);
create policy "Users can unfollow"
  on public.user_follows for delete using (auth.uid() = follower_id);

-- story_views
create policy "Story views are viewable by everyone"
  on public.story_views for select using (true);
create policy "Authenticated users can record story views"
  on public.story_views for insert with check (auth.uid() = viewer_id);

-- notifications
create policy "Users can view own notifications"
  on public.notifications for select using (auth.uid() = user_id);
create policy "Authenticated users can create notifications"
  on public.notifications for insert with check (auth.role() = 'authenticated');
create policy "Users can update own notifications"
  on public.notifications for update using (auth.uid() = user_id);
create policy "Users can delete own notifications"
  on public.notifications for delete using (auth.uid() = user_id);

-- Storage policies
create policy "Anyone can view post images"
  on storage.objects for select using (bucket_id = 'posts');
create policy "Authenticated users can upload post images"
  on storage.objects for insert with check (bucket_id = 'posts' and auth.role() = 'authenticated');
create policy "Users can delete own post images"
  on storage.objects for delete using (bucket_id = 'posts' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Anyone can view avatars"
  on storage.objects for select using (bucket_id = 'avatars');
create policy "Authenticated users can upload avatars"
  on storage.objects for insert with check (bucket_id = 'avatars' and auth.role() = 'authenticated');
create policy "Users can update own avatar"
  on storage.objects for update using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
