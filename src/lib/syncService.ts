/**
 * Sync Service
 * Pulls data from Supabase and upserts it into local SQLite.
 * Call hydrateAll() on app foreground or after login.
 */

import { supabase, isSupabaseConfigured } from './supabase';
import { executeSql } from '../database/sqlite';
import { User, Post, Story, Notification } from '../types';
import { useAuthStore } from '../store/authStore';

// ── Mappers: Supabase snake_case → app camelCase ──

function mapProfile(row: any): User {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.display_name ?? '',
    bio: row.bio ?? '',
    profileImageUrl: row.profile_image_url ?? '',
    followersCount: row.followers_count ?? 0,
    followingCount: row.following_count ?? 0,
    postsCount: row.posts_count ?? 0,
    isVerified: row.is_verified ?? false,
    isPrivate: row.is_private ?? false,
    website: row.website ?? '',
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

function mapPost(row: any): Post {
  return {
    id: row.id,
    userId: row.user_id,
    caption: row.caption ?? '',
    imageUrl: row.image_url ?? '',
    likesCount: row.likes_count ?? 0,
    commentsCount: row.comments_count ?? 0,
    location: row.location ?? '',
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

function mapStory(row: any): Story {
  return {
    id: row.id,
    userId: row.user_id,
    imageUrl: row.image_url ?? '',
    text: row.text ?? '',
    backgroundColor: row.background_color ?? '#000000',
    textColor: row.text_color ?? '#ffffff',
    viewsCount: row.views_count ?? 0,
    expiresAt: new Date(row.expires_at).getTime(),
    createdAt: new Date(row.created_at).getTime(),
  };
}

function mapNotification(row: any): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    fromUserId: row.from_user_id,
    postId: row.post_id ?? undefined,
    commentId: row.comment_id ?? undefined,
    text: row.text ?? '',
    isRead: row.is_read ?? false,
    createdAt: new Date(row.created_at).getTime(),
  };
}

// ── Upsert helpers (INSERT OR REPLACE INTO SQLite) ──

async function upsertUser(user: User): Promise<void> {
  await executeSql(
    `INSERT OR REPLACE INTO users
      (id, username, email, displayName, bio, profileImageUrl,
       followersCount, followingCount, postsCount, isVerified,
       isPrivate, website, createdAt, updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      user.id, user.username, user.email, user.displayName,
      user.bio, user.profileImageUrl, user.followersCount,
      user.followingCount, user.postsCount, user.isVerified ? 1 : 0,
      user.isPrivate ? 1 : 0, user.website, user.createdAt, user.updatedAt,
    ]
  );
}

async function upsertPost(post: Post): Promise<void> {
  // INSERT OR IGNORE only writes the row when it doesn't exist yet,
  // so local likesCount / commentsCount on existing posts are never overwritten.
  await executeSql(
    `INSERT OR IGNORE INTO posts
      (id, userId, caption, imageUrl, likesCount, commentsCount,
       location, createdAt, updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [
      post.id, post.userId, post.caption, post.imageUrl,
      post.likesCount, post.commentsCount, post.location,
      post.createdAt, post.updatedAt,
    ]
  );
  // For existing posts, update only text/metadata fields — never the counters.
  await executeSql(
    `UPDATE posts
     SET caption = ?, imageUrl = ?, location = ?, updatedAt = ?
     WHERE id = ?`,
    [post.caption, post.imageUrl, post.location, post.updatedAt, post.id]
  );
}

async function upsertStory(story: Story): Promise<void> {
  await executeSql(
    `INSERT OR REPLACE INTO stories
      (id, userId, imageUrl, text, backgroundColor, textColor,
       viewsCount, expiresAt, createdAt)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [
      story.id, story.userId, story.imageUrl, story.text,
      story.backgroundColor, story.textColor, story.viewsCount,
      story.expiresAt, story.createdAt,
    ]
  );
}

async function upsertNotification(n: Notification): Promise<void> {
  await executeSql(
    `INSERT OR REPLACE INTO notifications
      (id, userId, type, fromUserId, postId, commentId, text, isRead, createdAt)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [
      n.id, n.userId, n.type, n.fromUserId,
      n.postId ?? null, n.commentId ?? null,
      n.text, n.isRead ? 1 : 0, n.createdAt,
    ]
  );
}

// ── Hydration functions ───
/** Pull the user's own profile from Supabase and upsert into SQLite */
export async function hydrateUser(userId: string): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error || !data) return null;
  const user = mapProfile(data);
  await upsertUser(user);
  // Keep in-memory auth store in sync so the UI reflects the latest counts
  const currentUser = useAuthStore.getState().user;
  if (currentUser && currentUser.id === user.id) {
    useAuthStore.getState().setUser(user);
  }
  return user;
}

/** Pull the latest 40 feed posts from Supabase and upsert into SQLite */
export async function hydrateFeed(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(40);
  if (error || !data) return;

  for (const row of data) {
    const post = mapPost(row);
    await upsertPost(post);
    // Also upsert the post author so getFeedPosts JOIN works
    if (row.user_id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', row.user_id)
        .single();
      if (profile) await upsertUser(mapProfile(profile));
    }
  }
}

/** Pull active stories from Supabase and upsert into SQLite */
export async function hydrateStories(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('stories')
    .select('*')
    .gt('expires_at', now)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error || !data) return;

  for (const row of data) {
    await upsertStory(mapStory(row));
  }
}

/** Pull the user's latest 50 notifications from Supabase and upsert into SQLite */
export async function hydrateNotifications(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error || !data) return;

  for (const row of data) {
    await upsertNotification(mapNotification(row));
  }
}

/** Run all hydration functions. Safe to call on every app foreground. */
export async function hydrateAll(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  await Promise.allSettled([
    hydrateUser(userId),
    hydrateFeed(userId),
    hydrateStories(userId),
    hydrateNotifications(userId),
  ]);
}
