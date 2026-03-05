import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { RootNavigator } from './src/navigation';
import { initDatabase } from './src/database/sqlite';
import { getUserByEmail, createUser } from './src/database/userRepository';
import { useAuthStore } from './src/store/authStore';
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
    }
    init().catch(err => console.error('❌ Database init error:', err));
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
