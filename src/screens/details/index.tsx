/**
 * Pantallas de Detalles - Placeholders (no utilizadas, ver archivos individuales)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../components/UI';

export const CommentsScreen = ({ route, navigation }: any) => (
  <SafeAreaView style={s.container} edges={['top']}>
    <EmptyState title="Comentarios" message="Los comentarios aparecerán aquí" />
  </SafeAreaView>
);

export const FollowersScreen = ({ route, navigation }: any) => (
  <SafeAreaView style={s.container} edges={['top']}>
    <EmptyState title="Seguidores" message="Los seguidores aparecerán aquí" />
  </SafeAreaView>
);

export const FollowingScreen = ({ route, navigation }: any) => (
  <SafeAreaView style={s.container} edges={['top']}>
    <EmptyState title="Siguiendo" message="Los usuarios que sigues aparecerán aquí" />
  </SafeAreaView>
);

export const StoryViewerScreen = ({ route, navigation }: any) => (
  <SafeAreaView style={s.darkContainer} edges={['top']}>
    <View style={s.center}>
      <Text style={s.whiteText}>Visor de Historias</Text>
    </View>
  </SafeAreaView>
);

export const LikesScreen = ({ route, navigation }: any) => (
  <SafeAreaView style={s.container} edges={['top']}>
    <EmptyState title="Likes" message="Las personas que dieron like aparecerán aquí" />
  </SafeAreaView>
);

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  darkContainer: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  whiteText: { color: '#fff', fontSize: 24 },
});

