/**
 * Sistema de base de datos SQLite para Idatgram
 * Maneja la creación de tablas y operaciones CRUD
 */

import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { User, Post, Comment, Story, PostLike, CommentLike, SavedPost, UserFollow, StoryView, Notification } from '../types';

let db: SQLiteDatabase | null = null;

/**
 * Inicializa la conexión a la base de datos
 */
export async function initDatabase() {
  try {
    db = await openDatabaseAsync('idatgram.db');
    console.log('✅ Base de datos inicializada');
    await createTables();
    return db;
  } catch (error) {
    console.error('❌ Error inicializando base de datos:', error);
    throw error;
  }
}

/**
 * Obtiene la instancia de la base de datos
 */
export function getDatabase() {
  if (!db) {
    throw new Error('Base de datos no inicializada. Llama a initDatabase() primero.');
  }
  return db;
}

/**
 * Crea todas las tablas necesarias
 */
async function createTables() {
  const database = getDatabase();

  // Run each statement individually — passing one giant multi-statement string
  // to execAsync causes a NullPointerException on Android with expo-sqlite.
  const statements = [
    // users
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      displayName TEXT NOT NULL,
      bio TEXT DEFAULT '',
      profileImageUrl TEXT DEFAULT '',
      followersCount INTEGER DEFAULT 0,
      followingCount INTEGER DEFAULT 0,
      postsCount INTEGER DEFAULT 0,
      isVerified BOOLEAN DEFAULT 0,
      isPrivate BOOLEAN DEFAULT 0,
      website TEXT DEFAULT '',
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    )`,
    // posts
    `CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      caption TEXT DEFAULT '',
      imageUrl TEXT NOT NULL,
      likesCount INTEGER DEFAULT 0,
      commentsCount INTEGER DEFAULT 0,
      location TEXT DEFAULT '',
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_posts_userId ON posts(userId)`,
    `CREATE INDEX IF NOT EXISTS idx_posts_createdAt ON posts(createdAt DESC)`,
    // comments
    `CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      postId TEXT NOT NULL,
      userId TEXT NOT NULL,
      text TEXT NOT NULL,
      likesCount INTEGER DEFAULT 0,
      repliesCount INTEGER DEFAULT 0,
      parentCommentId TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      FOREIGN KEY(postId) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(parentCommentId) REFERENCES comments(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_comments_postId ON comments(postId)`,
    `CREATE INDEX IF NOT EXISTS idx_comments_userId ON comments(userId)`,
    `CREATE INDEX IF NOT EXISTS idx_comments_parentCommentId ON comments(parentCommentId)`,
    // stories
    `CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      imageUrl TEXT NOT NULL,
      text TEXT DEFAULT '',
      backgroundColor TEXT DEFAULT '#000000',
      textColor TEXT DEFAULT '#FFFFFF',
      viewsCount INTEGER DEFAULT 0,
      expiresAt INTEGER NOT NULL,
      createdAt INTEGER NOT NULL,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_stories_userId ON stories(userId)`,
    `CREATE INDEX IF NOT EXISTS idx_stories_expiresAt ON stories(expiresAt)`,
    // post_likes
    `CREATE TABLE IF NOT EXISTS post_likes (
      postId TEXT NOT NULL,
      userId TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      PRIMARY KEY(postId, userId),
      FOREIGN KEY(postId) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_post_likes_userId ON post_likes(userId)`,
    // comment_likes
    `CREATE TABLE IF NOT EXISTS comment_likes (
      commentId TEXT NOT NULL,
      userId TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      PRIMARY KEY(commentId, userId),
      FOREIGN KEY(commentId) REFERENCES comments(id) ON DELETE CASCADE,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_comment_likes_userId ON comment_likes(userId)`,
    // saved_posts
    `CREATE TABLE IF NOT EXISTS saved_posts (
      postId TEXT NOT NULL,
      userId TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      PRIMARY KEY(postId, userId),
      FOREIGN KEY(postId) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_saved_posts_userId ON saved_posts(userId)`,
    // user_follows
    `CREATE TABLE IF NOT EXISTS user_follows (
      followerId TEXT NOT NULL,
      followingId TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      PRIMARY KEY(followerId, followingId),
      FOREIGN KEY(followerId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(followingId) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_user_follows_followerId ON user_follows(followerId)`,
    `CREATE INDEX IF NOT EXISTS idx_user_follows_followingId ON user_follows(followingId)`,
    // story_views
    `CREATE TABLE IF NOT EXISTS story_views (
      storyId TEXT NOT NULL,
      viewerId TEXT NOT NULL,
      viewedAt INTEGER NOT NULL,
      PRIMARY KEY(storyId, viewerId),
      FOREIGN KEY(storyId) REFERENCES stories(id) ON DELETE CASCADE,
      FOREIGN KEY(viewerId) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_story_views_storyId ON story_views(storyId)`,
    `CREATE INDEX IF NOT EXISTS idx_story_views_viewerId ON story_views(viewerId)`,
    // notifications
    `CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      type TEXT NOT NULL,
      fromUserId TEXT NOT NULL,
      postId TEXT,
      commentId TEXT,
      text TEXT NOT NULL,
      isRead BOOLEAN DEFAULT 0,
      createdAt INTEGER NOT NULL,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(fromUserId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(postId) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY(commentId) REFERENCES comments(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_notifications_userId ON notifications(userId)`,
    `CREATE INDEX IF NOT EXISTS idx_notifications_isRead ON notifications(isRead)`,
    `CREATE INDEX IF NOT EXISTS idx_notifications_createdAt ON notifications(createdAt DESC)`,
  ];

  try {
    for (const sql of statements) {
      await database.execAsync(sql);
    }
    console.log('✅ Tablas creadas correctamente');
  } catch (error) {
    console.error('❌ Error creando tablas:', error);
    throw error;
  }
}

/**
 * Ejecuta una consulta SELECT con parámetros
 */
export async function queryDatabase<T>(
  sql: string,
  params?: (string | number | boolean | null | undefined)[]
): Promise<T[]> {
  const database = getDatabase();
  try {
    const bound = (params || []).map(v => v ?? null) as (string | number | boolean | null)[];
    const result = await database.getAllAsync<T>(sql, bound);
    return result;
  } catch (error) {
    console.error('❌ Error en query:', error, 'SQL:', sql);
    throw error;
  }
}

/**
 * Ejecuta una consulta que retorna una fila
 */
export async function queryDatabaseOne<T>(
  sql: string,
  params?: (string | number | boolean | null | undefined)[]
): Promise<T | null> {
  const database = getDatabase();
  try {
    const bound = (params || []).map(v => v ?? null) as (string | number | boolean | null)[];
    const result = await database.getFirstAsync<T>(sql, bound);
    return result ?? null;
  } catch (error) {
    console.error('❌ Error en query:', error, 'SQL:', sql);
    throw error;
  }
}

/**
 * Ejecuta una operación INSERT, UPDATE o DELETE
 */
export async function executeSql(
  sql: string,
  params?: (string | number | boolean | null | undefined)[]
) {
  const database = getDatabase();
  try {
    const bound = (params || []).map(v => v ?? null) as (string | number | boolean | null)[];
    await database.runAsync(sql, bound);
  } catch (error) {
    console.error('❌ Error ejecutando SQL:', error, 'SQL:', sql);
    throw error;
  }
}

/**
 * Inicia una transación
 */
export async function beginTransaction() {
  const database = getDatabase();
  await database.execAsync('BEGIN TRANSACTION');
}

/**
 * Confirma una transacción
 */
export async function commitTransaction() {
  const database = getDatabase();
  await database.execAsync('COMMIT');
}

/**
 * Revierte una transacción
 */
export async function rollbackTransaction() {
  const database = getDatabase();
  await database.execAsync('ROLLBACK');
}

/**
 * Limpia toda la base de datos (para desarrollo/testing)
 */
export async function clearDatabase() {
  const database = getDatabase();
  try {
    await database.execAsync(`
      DELETE FROM notifications;
      DELETE FROM story_views;
      DELETE FROM user_follows;
      DELETE FROM saved_posts;
      DELETE FROM comment_likes;
      DELETE FROM post_likes;
      DELETE FROM comments;
      DELETE FROM stories;
      DELETE FROM posts;
      DELETE FROM users;
    `);
    console.log('✅ Base de datos limpiada');
  } catch (error) {
    console.error('❌ Error limpiando base de datos:', error);
    throw error;
  }
}

/**
 * Cierra la conexión a la base de datos
 */
export async function closeDatabase() {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}
