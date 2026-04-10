/**
 * Store de Posts (Feed)
 * Manejo del estado del feed de posts
 */

import { create } from 'zustand';
import { PostWithUser, PostsState } from '../types';
import { getFeedPosts, likePost, unlikePost, savePost, unsavePost, deletePost as deletePostLocal } from '../database/postRepository';
import { useAuthStore } from './authStore';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface PostsStore extends PostsState {
  loadPosts: (refresh?: boolean) => Promise<void>;
  loadMorePosts: () => Promise<void>;
  toggleLike: (postId: string) => Promise<void>;
  toggleSave: (postId: string) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  updatePost: (postId: string, post: PostWithUser) => void;
}

export const usePostsStore = create<PostsStore>((set, get) => ({
  posts: [],
  isLoading: false,
  error: null,
  hasMore: true,
  page: 0,

  loadPosts: async (refresh = true) => {
    const user = useAuthStore.getState().user;
    if (!user) {
      set({ error: 'Usuario no autenticado' });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const newPage = refresh ? 0 : get().page;
      const posts = await getFeedPosts(user.id, 20, newPage * 20);
      
      set({
        posts: refresh ? posts : [...get().posts, ...posts],
        isLoading: false,
        page: newPage + 1,
        hasMore: posts.length === 20,
      });
    } catch (error) {
      set({ 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'Error cargando posts' 
      });
    }
  },

  loadMorePosts: async () => {
    if (!get().hasMore || get().isLoading) return;
    const user = useAuthStore.getState().user;
    if (!user) return;

    try {
      const newPage = get().page;
      const posts = await getFeedPosts(user.id, 20, newPage * 20);
      
      set({
        posts: [...get().posts, ...posts],
        page: newPage + 1,
        hasMore: posts.length === 20,
      });
    } catch (error) {
      console.error('Error cargando más posts:', error);
    }
  },

  toggleLike: async (postId: string) => {
    const user = useAuthStore.getState().user;
    if (!user) return;

    const post = get().posts.find(p => p.id === postId);
    if (!post) return;

    try {
      const newPosts = get().posts.map(p => {
        if (p.id !== postId) return p;
        if (post.isLiked) {
          unlikePost(postId, user.id);
          if (isSupabaseConfigured()) {
            supabase.from('post_likes').delete()
              .eq('post_id', postId).eq('user_id', user.id)
              .then(({ error }) => { if (error) console.error('Remote unlike failed:', error.message); });
          }
          return { ...p, isLiked: false, likesCount: Math.max(0, p.likesCount - 1) };
        } else {
          likePost(postId, user.id);
          if (isSupabaseConfigured()) {
            supabase.from('post_likes').insert({ post_id: postId, user_id: user.id })
              .then(({ error }) => { if (error) console.error('Remote like failed:', error.message); });
          }
          return { ...p, isLiked: true, likesCount: p.likesCount + 1 };
        }
      });
      set({ posts: newPosts });
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  },

  toggleSave: async (postId: string) => {
    const user = useAuthStore.getState().user;
    if (!user) return;

    const post = get().posts.find(p => p.id === postId);
    if (!post) return;

    try {
      if (post.isSaved) {
        await unsavePost(postId, user.id);
        if (isSupabaseConfigured()) {
          supabase.from('saved_posts').delete()
            .eq('post_id', postId).eq('user_id', user.id)
            .then(({ error }) => { if (error) console.error('Remote unsave failed:', error.message); });
        }
      } else {
        await savePost(postId, user.id);
        if (isSupabaseConfigured()) {
          supabase.from('saved_posts').insert({ post_id: postId, user_id: user.id })
            .then(({ error }) => { if (error) console.error('Remote save failed:', error.message); });
        }
      }

      const newPosts = get().posts.map(p =>
        p.id === postId ? { ...p, isSaved: !p.isSaved } : p
      );
      set({ posts: newPosts });
    } catch (error) {
      console.error('Error toggling save:', error);
    }
  },

  deletePost: async (postId: string) => {
    await deletePostLocal(postId).catch(console.error);
    if (isSupabaseConfigured()) {
      supabase.from('posts').delete().eq('id', postId)
        .then(({ error }) => { if (error) console.error('Remote delete failed:', error.message); });
    }
    const newPosts = get().posts.filter(p => p.id !== postId);
    set({ posts: newPosts });
  },

  updatePost: (postId: string, updatedPost: PostWithUser) => {
    const newPosts = get().posts.map(p => 
      p.id === postId ? updatedPost : p
    );
    set({ posts: newPosts });
  },
}));
