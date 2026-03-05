/**
 * Servicios de API
 */

import apiClient from '../api/client';
import { User, LoginRequest, RegisterRequest } from '../types';

export const authService = {
  /**
   * Inicia sesión con email y contraseña
   */
  login: async (email: string, password: string) => {
    const response = await apiClient.post<{ token: string; user: User }>('/auth/login', {
      email,
      password,
    });
    return response.data;
  },

  /**
   * Registra un nuevo usuario
   */
  register: async (data: RegisterRequest) => {
    const response = await apiClient.post<{ token: string; user: User }>('/auth/register', data);
    return response.data;
  },

  /**
   * Recupera la contraseña
   */
  forgotPassword: async (email: string) => {
    const response = await apiClient.post<{ message: string }>('/auth/forgot-password', {
      email,
    });
    return response.data;
  },

  /**
   * Obtiene el perfil del usuario actual
   */
  getCurrentUser: async () => {
    const response = await apiClient.get<User>('/auth/me');
    return response.data;
  },
};

export const postsService = {
  /**
   * Obtiene el feed de posts
   */
  getFeed: async (page: number = 1, limit: number = 20) => {
    const response = await apiClient.get('/posts/feed', {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Obtiene un post específico
   */
  getPost: async (postId: string) => {
    const response = await apiClient.get(`/posts/${postId}`);
    return response.data;
  },

  /**
   * Crea un nuevo post
   */
  createPost: async (data: FormData) => {
    const response = await apiClient.post('/posts', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Edita un post
   */
  updatePost: async (postId: string, data: any) => {
    const response = await apiClient.patch(`/posts/${postId}`, data);
    return response.data;
  },

  /**
   * Elimina un post
   */
  deletePost: async (postId: string) => {
    const response = await apiClient.delete(`/posts/${postId}`);
    return response.data;
  },

  /**
   * Da like a un post
   */
  likePost: async (postId: string) => {
    const response = await apiClient.post(`/posts/${postId}/like`);
    return response.data;
  },

  /**
   * Quita like a un post
   */
  unlikePost: async (postId: string) => {
    const response = await apiClient.delete(`/posts/${postId}/like`);
    return response.data;
  },

  /**
   * Guarda un post
   */
  savePost: async (postId: string) => {
    const response = await apiClient.post(`/posts/${postId}/save`);
    return response.data;
  },

  /**
   * Quita de guardados un post
   */
  unsavePost: async (postId: string) => {
    const response = await apiClient.delete(`/posts/${postId}/save`);
    return response.data;
  },
};

export const usersService = {
  /**
   * Obtiene el perfil de un usuario
   */
  getProfile: async (userId: string) => {
    const response = await apiClient.get(`/users/${userId}`);
    return response.data;
  },

  /**
   * Actualiza el perfil del usuario
   */
  updateProfile: async (data: any) => {
    const response = await apiClient.patch('/users/profile', data);
    return response.data;
  },

  /**
   * Obtiene los posts de un usuario
   */
  getUserPosts: async (userId: string, page: number = 1, limit: number = 20) => {
    const response = await apiClient.get(`/users/${userId}/posts`, {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Sigue a un usuario
   */
  followUser: async (userId: string) => {
    const response = await apiClient.post(`/users/${userId}/follow`);
    return response.data;
  },

  /**
   * Deja de seguir a un usuario
   */
  unfollowUser: async (userId: string) => {
    const response = await apiClient.delete(`/users/${userId}/follow`);
    return response.data;
  },

  /**
   * Obtiene los seguidores de un usuario
   */
  getFollowers: async (userId: string, page: number = 1, limit: number = 20) => {
    const response = await apiClient.get(`/users/${userId}/followers`, {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Obtiene a quién sigue un usuario
   */
  getFollowing: async (userId: string, page: number = 1, limit: number = 20) => {
    const response = await apiClient.get(`/users/${userId}/following`, {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Busca usuarios
   */
  searchUsers: async (query: string, limit: number = 20) => {
    const response = await apiClient.get('/users/search', {
      params: { q: query, limit },
    });
    return response.data;
  },
};

export const commentsService = {
  /**
   * Obtiene los comentarios de un post
   */
  getComments: async (postId: string, page: number = 1, limit: number = 20) => {
    const response = await apiClient.get(`/posts/${postId}/comments`, {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Crea un comentario
   */
  createComment: async (postId: string, text: string, parentCommentId?: string) => {
    const response = await apiClient.post(`/posts/${postId}/comments`, {
      text,
      parentCommentId,
    });
    return response.data;
  },

  /**
   * Elimina un comentario
   */
  deleteComment: async (commentId: string) => {
    const response = await apiClient.delete(`/comments/${commentId}`);
    return response.data;
  },

  /**
   * Da like a un comentario
   */
  likeComment: async (commentId: string) => {
    const response = await apiClient.post(`/comments/${commentId}/like`);
    return response.data;
  },

  /**
   * Quita like a un comentario
   */
  unlikeComment: async (commentId: string) => {
    const response = await apiClient.delete(`/comments/${commentId}/like`);
    return response.data;
  },
};

export const notificationsService = {
  /**
   * Obtiene las notificaciones del usuario
   */
  getNotifications: async (page: number = 1, limit: number = 20) => {
    const response = await apiClient.get('/notifications', {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Marca una notificación como leída
   */
  markAsRead: async (notificationId: string) => {
    const response = await apiClient.patch(`/notifications/${notificationId}/read`);
    return response.data;
  },

  /**
   * Marca todas las notificaciones como leídas
   */
  markAllAsRead: async () => {
    const response = await apiClient.patch('/notifications/read-all');
    return response.data;
  },

  /**
   * Obtiene el conteo de no leídas
   */
  getUnreadCount: async () => {
    const response = await apiClient.get<{ count: number }>('/notifications/unread-count');
    return response.data;
  },
};

export const storiesService = {
  /**
   * Obtiene las historias del feed
   */
  getFeedStories: async () => {
    const response = await apiClient.get('/stories/feed');
    return response.data;
  },

  /**
   * Obtiene las historias de un usuario
   */
  getUserStories: async (userId: string) => {
    const response = await apiClient.get(`/users/${userId}/stories`);
    return response.data;
  },

  /**
   * Crea una historia
   */
  createStory: async (data: FormData) => {
    const response = await apiClient.post('/stories', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Registra una vista de historia
   */
  viewStory: async (storyId: string) => {
    const response = await apiClient.post(`/stories/${storyId}/view`);
    return response.data;
  },
};
