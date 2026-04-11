/**
 * Store de Historias
 * Manejo del estado de historias
 */

import { create } from 'zustand';
import { UserStories, StoriesState, Story } from '../types';
import { getActiveStoriesForFeed, recordStoryView, cleanExpiredStories, createStory } from '../database/storyRepository';
import { useAuthStore } from './authStore';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { uploadImage } from '../utils/uploadImage';

const generateId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

interface StoriesStore extends StoriesState {
  loadStories: () => Promise<void>;
  recordView: (storyId: string) => Promise<void>;
  dismissStory: (userId: string) => void;
  cleanExpired: () => Promise<void>;
  addStory: (imageUri: string, text?: string) => Promise<void>;
}

export const useStoriesStore = create<StoriesStore>((set, get) => ({
  stories: [],
  isLoading: false,
  error: null,

  loadStories: async () => {
    const user = useAuthStore.getState().user;
    if (!user) {
      set({ error: 'Usuario no autenticado' });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const stories = await getActiveStoriesForFeed(user.id);
      set({ stories, isLoading: false });
    } catch (error) {
      set({ 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'Error cargando historias' 
      });
    }
  },

  recordView: async (storyId: string) => {
    const user = useAuthStore.getState().user;
    if (!user) return;

    try {
      await recordStoryView(storyId, user.id);
      if (isSupabaseConfigured()) {
        supabase.from('story_views').insert({ story_id: storyId, viewer_id: user.id })
          .then(({ error }) => { if (error) console.error('Remote story view failed:', error.message); });
      }
    } catch (error) {
      console.error('Error recording story view:', error);
    }
  },

  dismissStory: (userId: string) => {
    const newStories = get().stories.filter(s => s.user.id !== userId);
    set({ stories: newStories });
  },

  cleanExpired: async () => {
    try {
      await cleanExpiredStories();
      get().loadStories();
    } catch (error) {
      console.error('Error cleaning expired stories:', error);
    }
  },

  addStory: async (imageUri: string, text?: string) => {
    const user = useAuthStore.getState().user;
    if (!user) return;

    set({ isLoading: true, error: null });
    try {
      const storyId = generateId();

      // Upload image to Supabase Storage (falls back to local URI if not configured)
      const imagePath = `${user.id}/${storyId}.jpg`;
      const imageUrl = await uploadImage(imageUri, 'stories', imagePath);

      const story: Story = {
        id: storyId,
        userId: user.id,
        imageUrl,
        text: text ?? '',
        backgroundColor: '',
        textColor: '',
        viewsCount: 0,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        createdAt: Date.now(),
      };

      await createStory(story);

      // Sync to Supabase in the background
      if (isSupabaseConfigured()) {
        supabase.from('stories').insert({
          id: story.id,
          user_id: story.userId,
          image_url: story.imageUrl,
          text: story.text,
          background_color: story.backgroundColor,
          text_color: story.textColor,
          views_count: 0,
          expires_at: new Date(story.expiresAt).toISOString(),
        }).then(({ error }) => {
          if (error) console.error('Remote story sync failed:', error.message);
        });
      }

      await get().loadStories();
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error publicando historia',
      });
      throw error; // re-throw so the screen can catch it
    }
  },
}));
