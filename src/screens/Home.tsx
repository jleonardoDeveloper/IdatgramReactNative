/**
 * Pantalla de Inicio (Home/Feed)
 */

import React, { useEffect } from 'react';
import {
  View,
  FlatList,
  RefreshControl,
  Image,
  TouchableOpacity,
  Text,
  StyleSheet,
  Dimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePostsStore } from '../store/postsStore';
import { useStoriesStore } from '../store/storiesStore';
import { useAuthStore } from '../store/authStore';
import { PostCard, LoadingSpinner, EmptyState } from '../components/UI';

const { width: W } = Dimensions.get('window');

const HomeScreen = ({ navigation }: any) => {
  const { posts, isLoading, loadPosts, loadMorePosts, toggleLike, deletePost } = usePostsStore();
  const { stories, loadStories } = useStoriesStore();
  const user = useAuthStore((state) => state.user);

  const handleMore = (item: any) => {
    if (item.userId !== user?.id) return;
    Alert.alert('Opciones', undefined, [
      {
        text: 'Editar publicación',
        onPress: () => navigation.navigate('PostDetail', { postId: item.id, openEdit: true }),
      },
      {
        text: 'Eliminar publicación',
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            'Eliminar publicación',
            '¿Estás seguro? Esta acción no se puede deshacer.',
            [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Eliminar',
                style: 'destructive',
                onPress: () => deletePost(item.id),
              },
            ],
          ),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  useEffect(() => {
    usePostsStore.getState().loadPosts();
    useStoriesStore.getState().loadStories();
  }, []);

  const renderStory = ({ item }: any) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('StoryViewer', { userId: item.user.id, storyIndex: 0 })}
      style={styles.storyItem}
    >
      <View style={[styles.storyRing, item.hasUnviewedStories ? styles.storyRingActive : styles.storyRingViewed]}>
        <Image
          source={{ uri: item.user.profileImageUrl }}
          style={styles.storyAvatar}
        />
      </View>
      <Text style={styles.storyUsername} numberOfLines={1}>{item.user.username}</Text>
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <>
      {/* Navbar */}
      <View style={styles.navbar}>
        <Text style={styles.logo}>idatgram</Text>
        <View style={styles.navIcons}>
          <TouchableOpacity style={styles.navIcon}>
            <Ionicons name="heart-outline" size={26} color="#000" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.navIcon}>
            <Ionicons name="paper-plane-outline" size={26} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Stories */}
      {stories && stories.length > 0 && (
        <View style={styles.storiesContainer}>
          <FlatList
            data={stories}
            horizontal
            showsHorizontalScrollIndicator={false}
            renderItem={renderStory}
            keyExtractor={(item) => item.user.id}
            contentContainerStyle={styles.storiesList}
          />
        </View>
      )}
    </>
  );

  if (isLoading && posts.length === 0) return <LoadingSpinner />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={posts}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
            onLike={() => toggleLike(item.id)}
            onComment={() => navigation.navigate('Comments', { postId: item.id })}
            onShare={() => {}}
            onMore={() => handleMore(item)}
          />
        )}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="images-outline"
            title="Sin posts"
            message="Cuando los usuarios que sigues publiquen, verás sus posts aquí."
          />
        }
        onEndReached={() => loadMorePosts()}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={() => loadPosts(true)} />
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
    backgroundColor: '#fff',
  },
  logo: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    fontStyle: 'italic',
    letterSpacing: -0.5,
  },
  navIcons: { flexDirection: 'row', alignItems: 'center' },
  navIcon: { marginLeft: 18 },
  storiesContainer: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
    backgroundColor: '#fff',
  },
  storiesList: { paddingHorizontal: 12, paddingVertical: 10 },
  storyItem: { alignItems: 'center', marginRight: 14, width: 66 },
  storyRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyRingActive: { borderWidth: 2.5, borderColor: '#C837AB' },
  storyRingViewed: { borderWidth: 2, borderColor: '#dbdbdb' },
  storyAvatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#dbdbdb' },
  storyUsername: { fontSize: 11, color: '#000', marginTop: 4, textAlign: 'center', width: 66 },
});

export default HomeScreen;

