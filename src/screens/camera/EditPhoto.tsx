/**
 * Pantalla de Edición de Foto
 */

import React, { useState } from 'react';
import { View, Image, ScrollView, TextInput, TouchableOpacity, Text, Dimensions, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { createPost } from '../../database/postRepository';
import { updateUserPostsCount } from '../../database/userRepository';
import { useAuthStore } from '../../store/authStore';
import { usePostsStore } from '../../store/postsStore';
import { LoadingSpinner } from '../../components/UI';

const { width } = Dimensions.get('window');

const EditPhotoScreen = ({ route, navigation }: any) => {
  const { imageUri } = route.params;
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const user = useAuthStore((state) => state.user);

  const handleShare = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const post = {
        id: String(Date.now()),
        userId: user.id,
        caption,
        imageUrl: imageUri,
        likesCount: 0,
        commentsCount: 0,
        location,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await createPost(post);
      // Increment the user's post counter in the database.
      await updateUserPostsCount(user.id, 1);
      // Also update the in-memory user object so the Profile tab
      // shows the correct post count without a full reload.
      useAuthStore.getState().setUser({ ...user, postsCount: user.postsCount + 1 });
      // Refresh the feed so the new post is visible immediately
      // when we land on the Home tab.
      await usePostsStore.getState().loadPosts();
      // getParent() → Tab.Navigator. One level, not two.
      navigation.getParent()?.navigate('Home');
    } catch (err) {
      console.error('Error sharing post:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={28} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nuevo post</Text>
        <TouchableOpacity onPress={handleShare}>
          <Text style={styles.shareBtn}>Compartir</Text>
        </TouchableOpacity>
      </View>

      <ScrollView>
        {/* Caption row with thumbnail */}
        <View style={styles.captionRow}>
          <Image source={{ uri: imageUri }} style={styles.thumbnail} />
          <TextInput
            style={styles.captionInput}
            placeholder="Escribe un pie de foto..."
            placeholderTextColor="#8e8e8e"
            value={caption}
            onChangeText={setCaption}
            multiline
          />
        </View>
        <View style={styles.divider} />

        {/* Location row */}
        <View style={styles.menuRow}>
          <Text style={styles.menuLabel}>Añadir ubicación</Text>
          <View style={styles.menuRight}>
            {location ? <Text style={styles.menuValue}>{location}</Text> : null}
            <Ionicons name="chevron-forward" size={18} color="#8e8e8e" />
          </View>
        </View>
        <View style={styles.divider} />

        {/* Tag people */}
        <TouchableOpacity style={styles.menuRow}>
          <Text style={styles.menuLabel}>Etiquetar personas</Text>
          <Ionicons name="chevron-forward" size={18} color="#8e8e8e" />
        </TouchableOpacity>
        <View style={styles.divider} />

        {/* Full image preview */}
        <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#000' },
  shareBtn: { fontSize: 15, fontWeight: '700', color: '#3797EF' },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    gap: 12,
  },
  thumbnail: { width: 60, height: 60, borderRadius: 4, backgroundColor: '#efefef' },
  captionInput: {
    flex: 1,
    fontSize: 15,
    color: '#000',
    minHeight: 60,
    textAlignVertical: 'top',
  },
  divider: { height: 0.5, backgroundColor: '#dbdbdb' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  menuLabel: { fontSize: 15, color: '#000' },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  menuValue: { fontSize: 14, color: '#8e8e8e' },
  preview: { width, height: width, marginTop: 10, backgroundColor: '#efefef' },
});

export default EditPhotoScreen;
