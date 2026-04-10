import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { RootNavigator } from './src/navigation';
import { initDatabase } from './src/database/sqlite';
import { getUserByEmail, createUser } from './src/database/userRepository';
import { useAuthStore } from './src/store/authStore';
import { supabase, isSupabaseConfigured } from './src/lib/supabase';
import { hydrateAll } from './src/lib/syncService';
import './global.css';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

async function seedDemoUser() {
  try {
    const existing = await getUserByEmail('test@example.com');
    if (!existing) {
      await createUser({
        id: 'demo-user-1',
        username: 'demo',
        email: 'test@example.com',
        displayName: 'Usuario Demo',
        bio: 'Cuenta de prueba',
        profileImageUrl: '',
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        isVerified: false,
        isPrivate: false,
        website: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      console.log('✅ Usuario demo creado');
    }
  } catch (e) {
    console.error('Error creando usuario demo:', e);
  }
}

export default function App() {
  useEffect(() => {
    async function init() {
      await initDatabase();
      console.log('✅ Database initialized');
      await seedDemoUser();
      await useAuthStore.getState().loadFromStorage();

      // Initial hydration after login is restored from storage
      const user = useAuthStore.getState().user;
      if (user) {
        hydrateAll(user.id).catch(console.error);
      }
    }
    init().catch(err => console.error('❌ Database init error:', err));
  }, []);

  // Supabase auth state listener: handle token refresh and sign-out
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT') {
          useAuthStore.getState().logout();
        } else if (event === 'TOKEN_REFRESHED' && session) {
          useAuthStore.getState().setToken(session.access_token);
          await useAuthStore.getState().saveToStorage();
        }
      }
    );
    return () => subscription.unsubscribe();
  }, []);

  // Hydrate SQLite from Supabase whenever the app comes to the foreground
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const user = useAuthStore.getState().user;
        if (user) {
          hydrateAll(user.id).catch(console.error);
        }
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <RootNavigator />
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
