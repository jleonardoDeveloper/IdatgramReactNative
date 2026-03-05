/**
 * Repositorio de Comentarios
 * Maneja todas las operaciones CRUD para comentarios
 */

import { Comment, CommentWithUser, CommentLike } from '../types';
import { queryDatabase, queryDatabaseOne, executeSql, beginTransaction, commitTransaction, rollbackTransaction } from './sqlite';
import { updatePostCommentsCount } from './postRepository';
import { getUserById } from './userRepository';

/**
 * Obtiene un comentario por ID
 */
export async function getCommentById(commentId: string): Promise<Comment | null> {
  return queryDatabaseOne<Comment>(
    'SELECT * FROM comments WHERE id = ?',
    [commentId]
  );
}

/**
 * Obtiene un comentario con información del usuario
 */
export async function getCommentWithUser(commentId: string, currentUserId: string): Promise<CommentWithUser | null> {
  const comment = await getCommentById(commentId);
  if (!comment) return null;

  const user = await getUserById(comment.userId);
  if (!user) return null;

  const isLiked = await isCommentLiked(commentId, currentUserId);

  return {
    ...comment,
    user,
    isLiked,
  };
}

/**
 * Crea un nuevo comentario
 */
export async function createComment(comment: Comment): Promise<void> {
  try {
    await beginTransaction();

    const sql = `
      INSERT INTO comments (
        id, postId, userId, text, likesCount, repliesCount,
        parentCommentId, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await executeSql(sql, [
      comment.id,
      comment.postId,
      comment.userId,
      comment.text,
      comment.likesCount,
      comment.repliesCount,
      comment.parentCommentId || null,
      comment.createdAt,
      comment.updatedAt,
    ]);

    await updatePostCommentsCount(comment.postId, 1);

    if (comment.parentCommentId) {
      await updateCommentRepliesCount(comment.parentCommentId, 1);
    }

    await commitTransaction();
  } catch (error) {
    await rollbackTransaction();
    throw error;
  }
}

/**
 * Actualiza un comentario
 */
export async function updateComment(commentId: string, updates: Partial<Comment>): Promise<void> {
  const fields: string[] = [];
  const values: (string | number)[] = [];

  if (updates.text !== undefined) {
    fields.push('text = ?');
    values.push(updates.text);
  }
  if (updates.likesCount !== undefined) {
    fields.push('likesCount = ?');
    values.push(updates.likesCount);
  }

  if (fields.length === 0) return;

  fields.push('updatedAt = ?');
  values.push(Date.now());
  values.push(commentId);

  const sql = `UPDATE comments SET ${fields.join(', ')} WHERE id = ?`;
  await executeSql(sql, values);
}

/**
 * Deleta un comentario
 */
export async function deleteComment(commentId: string): Promise<void> {
  try {
    const comment = await getCommentById(commentId);
    if (!comment) return;

    await beginTransaction();

    await executeSql(
      'DELETE FROM comments WHERE id = ?',
      [commentId]
    );

    await updatePostCommentsCount(comment.postId, -1);

    if (comment.parentCommentId) {
      await updateCommentRepliesCount(comment.parentCommentId, -1);
    }

    await commitTransaction();
  } catch (error) {
    await rollbackTransaction();
    throw error;
  }
}

/**
 * Obtiene los comentarios de un post
 */
export async function getPostComments(postId: string, currentUserId: string, limit: number = 20, offset: number = 0): Promise<CommentWithUser[]> {
  const comments = await queryDatabase<Comment>(
    `SELECT * FROM comments 
     WHERE postId = ? AND parentCommentId IS NULL
     ORDER BY createdAt DESC
     LIMIT ? OFFSET ?`,
    [postId, limit, offset]
  );

  const result: CommentWithUser[] = [];
  for (const comment of comments) {
    const user = await getUserById(comment.userId);
    if (user) {
      const isLiked = await isCommentLiked(comment.id, currentUserId);
      const replies = await getCommentReplies(comment.id, currentUserId);
      result.push({
        ...comment,
        user,
        isLiked,
        replies,
      });
    }
  }

  return result;
}

/**
 * Obtiene las respuestas a un comentario
 */
export async function getCommentReplies(commentId: string, currentUserId: string, limit: number = 5): Promise<CommentWithUser[]> {
  const comments = await queryDatabase<Comment>(
    `SELECT * FROM comments 
     WHERE parentCommentId = ?
     ORDER BY createdAt ASC
     LIMIT ?`,
    [commentId, limit]
  );

  const result: CommentWithUser[] = [];
  for (const comment of comments) {
    const user = await getUserById(comment.userId);
    if (user) {
      const isLiked = await isCommentLiked(comment.id, currentUserId);
      result.push({
        ...comment,
        user,
        isLiked,
      });
    }
  }

  return result;
}

/**
 * Actualiza el contador de respuestas de un comentario
 */
export async function updateCommentRepliesCount(commentId: string, delta: number): Promise<void> {
  const sql = `
    UPDATE comments 
    SET repliesCount = MAX(0, repliesCount + ?), updatedAt = ?
    WHERE id = ?
  `;
  await executeSql(sql, [delta, Date.now(), commentId]);
}

/**
 * Actualiza el contador de likes de un comentario
 */
export async function updateCommentLikesCount(commentId: string, delta: number): Promise<void> {
  const sql = `
    UPDATE comments 
    SET likesCount = MAX(0, likesCount + ?), updatedAt = ?
    WHERE id = ?
  `;
  await executeSql(sql, [delta, Date.now(), commentId]);
}

/**
 * Le gusta un comentario
 */
export async function likeComment(commentId: string, userId: string): Promise<void> {
  try {
    await beginTransaction();

    await executeSql(
      'INSERT INTO comment_likes (commentId, userId, createdAt) VALUES (?, ?, ?)',
      [commentId, userId, Date.now()]
    );

    await updateCommentLikesCount(commentId, 1);

    await commitTransaction();
  } catch (error) {
    await rollbackTransaction();
    throw error;
  }
}

/**
 * Deja de gustar un comentario
 */
export async function unlikeComment(commentId: string, userId: string): Promise<void> {
  try {
    await beginTransaction();

    await executeSql(
      'DELETE FROM comment_likes WHERE commentId = ? AND userId = ?',
      [commentId, userId]
    );

    await updateCommentLikesCount(commentId, -1);

    await commitTransaction();
  } catch (error) {
    await rollbackTransaction();
    throw error;
  }
}

/**
 * Verifica si un usuario le gusta un comentario
 */
export async function isCommentLiked(commentId: string, userId: string): Promise<boolean> {
  const result = await queryDatabaseOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM comment_likes WHERE commentId = ? AND userId = ?',
    [commentId, userId]
  );
  return result?.count === 1 ?? false;
}
