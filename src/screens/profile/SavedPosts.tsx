/**
 * Pantalla de Posts Guardados
 */

import React, { useEffect, useState } from 'react';
import { View, FlatList, Image, TouchableOpacity, RefreshControl, Text, Dimensions, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getSavedPosts } from '../../database/postRepository';
import type { PostWithUser } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { LoadingSpinner, EmptyState } from '../../components/UI';

const { width } = Dimensions.get('window');
const CELL = (width - 2) / 3;

const SavedPostsScreen = ({ navigation }: any) => {
  const [posts, setPosts] = useState<PostWithUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (user) loadSavedPosts();
  }, [user]);

  const loadSavedPosts = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const data = await getSavedPosts(user.id, 50);
      setPosts(data);
    } catch (err) {
      console.error('Error loading saved posts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ width: 36 }}>
          <Ionicons name="chevron-back" size={28} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Guardado</Text>
        <View style={{ width: 36 }} />
      </View>

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={posts}
          numColumns={3}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
              style={styles.cell}
            >
              <Image source={{ uri: item.imageUrl }} style={styles.cellImage} />
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <EmptyState
              icon="bookmark-outline"
              title="Sin publicaciones guardadas"
              message="Las publicaciones que guardes aparecerán aquí"
            />
          }
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadSavedPosts} />}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#000' },
  cell: { width: CELL, height: CELL, margin: 0.5, backgroundColor: '#efefef' },
  cellImage: { width: '100%', height: '100%' },
});

export default SavedPostsScreen;
