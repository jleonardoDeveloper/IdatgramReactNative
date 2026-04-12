/**
 * Repositorio de Posts
 * Maneja todas las operaciones CRUD para posts
 */

import { Post, PostWithUser, PostLike, SavedPost } from '../types';
import { queryDatabase, queryDatabaseOne, executeSql, beginTransaction, commitTransaction, rollbackTransaction } from './sqlite';
import { getUserById } from './userRepository';

/**
 * Obtiene un post por ID
 */
export async function getPostById(postId: string): Promise<Post | null> {
  return queryDatabaseOne<Post>(
    'SELECT * FROM posts WHERE id = ?',
    [postId]
  );
}

/**
 * Obtiene un post con información del usuario
 */
export async function getPostWithUser(postId: string, currentUserId: string): Promise<PostWithUser | null> {
  const post = await getPostById(postId);
  if (!post) return null;

  const user = await getUserById(post.userId);
  if (!user) return null;

  const isLiked = await isPostLiked(postId, currentUserId);
  const isSaved = await isPostSaved(postId, currentUserId);

  // Always derive the count from post_likes so it can't drift out of sync
  // with the stored counter (e.g. after a Supabase sync reset it to 0).
  const likeCountRow = await queryDatabaseOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM post_likes WHERE postId = ?',
    [postId]
  );
  const likesCount = likeCountRow?.count ?? post.likesCount;

  return {
    ...post,
    likesCount,
    user,
    isLiked,
    isSaved,
  };
}

/**
 * Crea un nuevo post
 */
export async function createPost(post: Post): Promise<void> {
  const sql = `
    INSERT INTO posts (
      id, userId, caption, imageUrl, likesCount, 
      commentsCount, location, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  await executeSql(sql, [
    post.id,
    post.userId,
    post.caption,
    post.imageUrl,
    post.likesCount,
    post.commentsCount,
    post.location,
    post.createdAt,
    post.updatedAt,
  ]);
}

/**
 * Actualiza un post
 */
export async function updatePost(postId: string, updates: Partial<Post>): Promise<void> {
  const fields: string[] = [];
  const values: (string | number)[] = [];

  if (updates.caption !== undefined) {
    fields.push('caption = ?');
    values.push(updates.caption);
  }
  if (updates.location !== undefined) {
    fields.push('location = ?');
    values.push(updates.location);
  }
  if (updates.likesCount !== undefined) {
    fields.push('likesCount = ?');
    values.push(updates.likesCount);
  }
  if (updates.commentsCount !== undefined) {
    fields.push('commentsCount = ?');
    values.push(updates.commentsCount);
  }

  if (fields.length === 0) return;

  fields.push('updatedAt = ?');
  values.push(Date.now());
  values.push(postId);

  const sql = `UPDATE posts SET ${fields.join(', ')} WHERE id = ?`;
  await executeSql(sql, values);
}

/**
 * Deleta un post
 */
export async function deletePost(postId: string): Promise<void> {
  const sql = 'DELETE FROM posts WHERE id = ?';
  await executeSql(sql, [postId]);
}

/**
 * Obtiene el feed de posts de los usuarios que sigue
 */
export async function getFeedPosts(userId: string, limit: number = 20, offset: number = 0): Promise<PostWithUser[]> {
  const posts = await queryDatabase<Post & { user_id: string; user_username: string }>(
    `SELECT 
      p.id, p.userId, p.caption, p.imageUrl, p.likesCount, 
      p.commentsCount, p.location, p.createdAt, p.updatedAt,
      u.id as user_id, u.username as user_username, u.displayName as user_displayName,
      u.profileImageUrl as user_profileImageUrl, u.isVerified as user_isVerified
     FROM posts p
     JOIN users u ON p.userId = u.id
     WHERE p.userId IN (
       SELECT followingId FROM user_follows WHERE followerId = ?
     ) OR p.userId = ?
     ORDER BY p.createdAt DESC
     LIMIT ? OFFSET ?`,
    [userId, userId, limit, offset]
  );

  const result: PostWithUser[] = [];
  for (const post of posts) {
    const user = await getUserById(post.userId);
    if (user) {
      const isLiked = await isPostLiked(post.id, userId);
      const isSaved = await isPostSaved(post.id, userId);
      result.push({
        ...post,
        user,
        isLiked,
        isSaved,
      });
    }
  }

  return result;
}

/**
 * Obtiene los posts de un usuario específico
 */
export async function getUserPosts(userId: string, currentUserId: string, limit: number = 20, offset: number = 0): Promise<PostWithUser[]> {
  const posts = await queryDatabase<Post>(
    `SELECT * FROM posts 
     WHERE userId = ?
     ORDER BY createdAt DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );

  const result: PostWithUser[] = [];
  for (const post of posts) {
    const user = await getUserById(post.userId);
    if (user) {
      const isLiked = await isPostLiked(post.id, currentUserId);
      const isSaved = await isPostSaved(post.id, currentUserId);
      result.push({
        ...post,
        user,
        isLiked,
        isSaved,
      });
    }
  }

  return result;
}

/**
 * Obtiene los posts guardados de un usuario
 */
export async function getSavedPosts(userId: string, limit: number = 20, offset: number = 0): Promise<PostWithUser[]> {
  const posts = await queryDatabase<Post>(
    `SELECT p.* FROM posts p
     JOIN saved_posts sp ON p.id = sp.postId
     WHERE sp.userId = ?
     ORDER BY sp.createdAt DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );

  const result: PostWithUser[] = [];
  for (const post of posts) {
    const user = await getUserById(post.userId);
    if (user) {
      result.push({
        ...post,
        user,
        isLiked: await isPostLiked(post.id, userId),
        isSaved: true,
      });
    }
  }

  return result;
}

/**
 * Actualiza el contador de likes de un post
 */
export async function updatePostLikesCount(postId: string, delta: number): Promise<void> {
  const sql = `
    UPDATE posts 
    SET likesCount = MAX(0, likesCount + ?), updatedAt = ?
    WHERE id = ?
  `;
  await executeSql(sql, [delta, Date.now(), postId]);
}

/**
 * Actualiza el contador de comentarios de un post
 */
export async function updatePostCommentsCount(postId: string, delta: number): Promise<void> {
  const sql = `
    UPDATE posts 
    SET commentsCount = MAX(0, commentsCount + ?), updatedAt = ?
    WHERE id = ?
  `;
  await executeSql(sql, [delta, Date.now(), postId]);
}

/**
 * Le gusta un post
 */
export async function likePost(postId: string, userId: string): Promise<void> {
  try {
    await beginTransaction();

    await executeSql(
      'INSERT INTO post_likes (postId, userId, createdAt) VALUES (?, ?, ?)',
      [postId, userId, Date.now()]
    );

    await updatePostLikesCount(postId, 1);

    await commitTransaction();
  } catch (error) {
    await rollbackTransaction();
    throw error;
  }
}

/**
 * Deja de gustar un post
 */
export async function unlikePost(postId: string, userId: string): Promise<void> {
  try {
    await beginTransaction();

    await executeSql(
      'DELETE FROM post_likes WHERE postId = ? AND userId = ?',
      [postId, userId]
    );

    await updatePostLikesCount(postId, -1);

    await commitTransaction();
  } catch (error) {
    await rollbackTransaction();
    throw error;
  }
}

/**
 * Verifica si un usuario le gusta un post
 */
export async function isPostLiked(postId: string, userId: string): Promise<boolean> {
  const result = await queryDatabaseOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM post_likes WHERE postId = ? AND userId = ?',
    [postId, userId]
  );
  return result?.count === 1 ?? false;
}

/**
 * Obtiene los usuarios que le gustan un post
 */
export async function getPostLikes(postId: string, limit: number = 20, offset: number = 0) {
  return queryDatabase<{ userId: string; createdAt: number }>(
    `SELECT userId, createdAt FROM post_likes 
     WHERE postId = ?
     ORDER BY createdAt DESC
     LIMIT ? OFFSET ?`,
    [postId, limit, offset]
  );
}

/**
 * Guarda un post
 */
export async function savePost(postId: string, userId: string): Promise<void> {
  await executeSql(
    'INSERT OR IGNORE INTO saved_posts (postId, userId, createdAt) VALUES (?, ?, ?)',
    [postId, userId, Date.now()]
  );
}

/**
 * Quita de guardados un post
 */
export async function unsavePost(postId: string, userId: string): Promise<void> {
  await executeSql(
    'DELETE FROM saved_posts WHERE postId = ? AND userId = ?',
    [postId, userId]
  );
}

/**
 * Verifica si un post está guardado
 */
export async function isPostSaved(postId: string, userId: string): Promise<boolean> {
  const result = await queryDatabaseOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM saved_posts WHERE postId = ? AND userId = ?',
    [postId, userId]
  );
  return result?.count === 1 ?? false;
}

/**
 * Busca posts por caption o location
 */
export async function searchPosts(query: string, limit: number = 20): Promise<Post[]> {
  const searchTerm = `%${query}%`;
  return queryDatabase<Post>(
    `SELECT * FROM posts 
     WHERE caption LIKE ? OR location LIKE ?
     ORDER BY createdAt DESC
     LIMIT ?`,
    [searchTerm, searchTerm, limit]
  );
}
