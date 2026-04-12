/**
 * Pantalla de Detalle de Post
 */

import React, { useEffect, useState, useRef } from 'react';
import {
  View, ScrollView, Image, TouchableOpacity, Text, Dimensions,
  StyleSheet, Alert, Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { getPostWithUser, updatePost, likePost, unlikePost, savePost, unsavePost } from '../../database/postRepository';
import { getPostComments } from '../../database/commentRepository';
import type { CommentWithUser } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { usePostsStore } from '../../store/postsStore';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { Avatar, LoadingSpinner, EmptyState } from '../../components/UI';
import LocationSearchModal from '../../components/LocationSearchModal';

const { width } = Dimensions.get('window');

const PostDetailScreen = ({ route }: any) => {
  const { postId, openEdit } = route.params;
  const [post, setPost] = useState<any>(null);
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditVisible, setIsEditVisible] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [isLocationModalVisible, setIsLocationModalVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const openEditHandledRef = useRef(false);
  const navigation = useNavigation<any>();
  const user = useAuthStore((state) => state.user);
  const { deletePost, updatePost: updatePostInStore } = usePostsStore();

  const handleToggleLike = async () => {
    if (!user || !post) return;
    const nowLiked = !post.isLiked;
    const updatedPost = {
      ...post,
      isLiked: nowLiked,
      likesCount: Math.max(0, post.likesCount + (nowLiked ? 1 : -1)),
    };
    setPost(updatedPost);
    updatePostInStore(post.id, updatedPost);
    try {
      if (nowLiked) {
        await likePost(post.id, user.id);
        if (isSupabaseConfigured()) {
          supabase.from('post_likes').insert({ post_id: post.id, user_id: user.id })
            .then(({ error }) => { if (error) console.error('Remote like failed:', error.message); });
        }
      } else {
        await unlikePost(post.id, user.id);
        if (isSupabaseConfigured()) {
          supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', user.id)
            .then(({ error }) => { if (error) console.error('Remote unlike failed:', error.message); });
        }
      }
    } catch (err) {
      // revert on failure
      setPost(post);
      updatePostInStore(post.id, post);
      console.error('Error toggling like:', err);
    }
  };

  const handleToggleSave = async () => {
    if (!user || !post) return;
    const nowSaved = !post.isSaved;
    const updatedPost = { ...post, isSaved: nowSaved };
    setPost(updatedPost);
    updatePostInStore(post.id, updatedPost);
    try {
      if (nowSaved) {
        await savePost(post.id, user.id);
        if (isSupabaseConfigured()) {
          supabase.from('saved_posts').insert({ post_id: post.id, user_id: user.id })
            .then(({ error }) => { if (error) console.error('Remote save failed:', error.message); });
        }
      } else {
        await unsavePost(post.id, user.id);
        if (isSupabaseConfigured()) {
          supabase.from('saved_posts').delete().eq('post_id', post.id).eq('user_id', user.id)
            .then(({ error }) => { if (error) console.error('Remote unsave failed:', error.message); });
        }
      }
    } catch (err) {
      setPost(post);
      updatePostInStore(post.id, post);
      console.error('Error toggling save:', err);
    }
  };

  useEffect(() => {
    loadPost();
  }, [postId]);

  useEffect(() => {
    if (openEdit && post && !openEditHandledRef.current) {
      openEditHandledRef.current = true;
      setEditCaption(post.caption ?? '');
      setEditLocation(post.location ?? '');
      setIsEditVisible(true);
    }
  }, [openEdit, post]);

  const handleOptionsPress = () => {
    if (!post || post.userId !== user?.id) return;
    Alert.alert('Opciones', undefined, [
      {
        text: 'Editar publicación',
        onPress: () => {
          setEditCaption(post.caption ?? '');
          setEditLocation(post.location ?? '');
          setIsEditVisible(true);
        },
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
                onPress: async () => {
                  await deletePost(postId);
                  navigation.goBack();
                },
              },
            ],
          ),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const handleSaveEdit = async () => {
    if (!post || isSaving) return;
    setIsSaving(true);
    try {
      const caption = editCaption.trim();
      const location = editLocation.trim();
      await updatePost(postId, { caption, location });
      const updated = { ...post, caption, location };
      setPost(updated);
      updatePostInStore(postId, updated);
      if (isSupabaseConfigured()) {
        supabase.from('posts').update({
          caption,
          location,
          updated_at: new Date().toISOString(),
        }).eq('id', postId)
          .then(({ error }) => { if (error) console.error('Remote post update failed:', error.message); });
      }
      setIsEditVisible(false);
    } catch (err) {
      console.error('Error saving post edit:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const loadPost = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const postData = await getPostWithUser(postId, user.id);
      if (postData) {
        setPost(postData);
        const commentsData = await getPostComments(postId, user.id, 20);
        setComments(commentsData);
      }
    } catch (err) {
      console.error('Error loading post:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <LoadingSpinner />;
  if (!post) {
    return (
      <EmptyState
        icon="image-outline"
        title="Post no encontrado"
        message="Este post no existe o ha sido eliminado"
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={28} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Publicación</Text>
        <View style={styles.headerBtn} />
      </View>

      <ScrollView>
        {/* Post header row */}
        <View style={styles.postHeader}>
          <Avatar source={post.user.profileImageUrl} size="md" />
          <View style={styles.postHeaderInfo}>
            <TouchableOpacity onPress={() => navigation.navigate('UserProfile', { userId: post.user.id })}>
              <Text style={styles.postUsername}>{post.user.username}</Text>
            </TouchableOpacity>
            {post.location ? <Text style={styles.postLocation}>{post.location}</Text> : null}
          </View>
          <TouchableOpacity onPress={handleOptionsPress}>
            <Ionicons name="ellipsis-horizontal" size={22} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Image */}
        <Image source={{ uri: post.imageUrl }} style={styles.postImage} />

        {/* Action bar */}
        <View style={styles.actionBar}>
          <View style={styles.actionLeft}>
            <TouchableOpacity onPress={handleToggleLike}>
              <Ionicons
                name={post.isLiked ? 'heart' : 'heart-outline'}
                size={26}
                color={post.isLiked ? '#ED4956' : '#000'}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionIcon} onPress={() => navigation.navigate('Comments', { postId: post.id })}>
              <Ionicons name="chatbubble-outline" size={24} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity>
              <Ionicons name="paper-plane-outline" size={24} color="#000" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={handleToggleSave}>
            <Ionicons name={post.isSaved ? 'bookmark' : 'bookmark-outline'} size={24} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Likes + caption */}
        <View style={styles.likesWrap}>
          <TouchableOpacity onPress={() => navigation.navigate('Likes', { postId: post.id })}>
              {post.likesCount > 0 && (
                <Text style={styles.likesText}>
                  {post.likesCount} Me gusta
                </Text>
              )}
            </TouchableOpacity>
          {post.caption ? (
            <Text style={styles.caption}>
              <Text style={styles.captionUsername}>{post.user.username} </Text>
              {post.caption}
            </Text>
          ) : null}
          <Text style={styles.timestamp}>
            {new Date(post.createdAt).toLocaleDateString()}
          </Text>
        </View>

        {/* Comments */}
        <View style={styles.commentsSection}>
          {comments.length > 0 ? (
            comments.map((comment) => (
              <View key={comment.id} style={styles.commentRow}>
                <Avatar source={comment.user.profileImageUrl} size="sm" />
                <Text style={styles.commentText}>
                  <Text style={styles.commentUsername}>{comment.user.username} </Text>
                  {comment.text}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.noComments}>Sin comentarios aún</Text>
          )}
        </View>
      </ScrollView>
      {/* Edit post modal */}
      <Modal
        visible={isEditVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsEditVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setIsEditVisible(false)} style={styles.headerBtn}>
              <Text style={styles.modalCancel}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Editar publicación</Text>
            <TouchableOpacity onPress={handleSaveEdit} disabled={isSaving} style={styles.headerBtn}>
              <Text style={[styles.modalSave, isSaving && { opacity: 0.4 }]}>
                {isSaving ? 'Guardando...' : 'Guardar'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Text style={styles.modalLabel}>Descripción</Text>
            <TextInput
              style={styles.modalInput}
              value={editCaption}
              onChangeText={setEditCaption}
              placeholder="Escribe una descripción..."
              placeholderTextColor="#8e8e8e"
              multiline
              autoFocus
            />
            <Text style={styles.modalLabel}>Ubicación</Text>
            <TouchableOpacity
              style={styles.locationRow}
              onPress={() => setIsLocationModalVisible(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="location-outline" size={18} color="#3797EF" style={{ marginRight: 8 }} />
              <Text style={editLocation ? styles.locationValue : styles.locationPlaceholder} numberOfLines={1}>
                {editLocation || 'Buscar ubicación...'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#8e8e8e" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>

            <LocationSearchModal
              visible={isLocationModalVisible}
              onClose={() => setIsLocationModalVisible(false)}
              onSelect={(loc) => setEditLocation(loc)}
              initialValue={editLocation}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  headerBtn: { width: 36 },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#000' },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  postHeaderInfo: { flex: 1, marginLeft: 10 },
  postUsername: { fontWeight: '600', fontSize: 14, color: '#000' },
  postLocation: { fontSize: 12, color: '#8e8e8e', marginTop: 1 },
  postImage: { width, height: width, backgroundColor: '#efefef' },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  actionLeft: { flexDirection: 'row', alignItems: 'center' },
  actionIcon: { marginLeft: 14, marginRight: 14 },
  likesWrap: { paddingHorizontal: 14, paddingBottom: 10 },
  likesText: { fontWeight: '600', fontSize: 13, color: '#000' },
  caption: { fontSize: 14, color: '#000', lineHeight: 20, marginTop: 4 },
  captionUsername: { fontWeight: '600' },
  timestamp: { fontSize: 11, color: '#8e8e8e', marginTop: 6 },
  commentsSection: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderTopWidth: 0.5,
    borderTopColor: '#dbdbdb',
    marginTop: 6,
  },
  commentRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, gap: 10 },
  commentUsername: { fontWeight: '600', color: '#000', fontSize: 13 },
  commentText: { flex: 1, fontSize: 13, color: '#000', lineHeight: 18 },
  noComments: { color: '#8e8e8e', fontSize: 14, textAlign: 'center', paddingVertical: 20 },
  modalContainer: { flex: 1, backgroundColor: '#fff' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  modalCancel: { fontSize: 15, color: '#000' },
  modalSave: { fontSize: 15, color: '#3797EF', fontWeight: '600' },
  modalBody: { padding: 16 },
  modalLabel: { fontSize: 12, fontWeight: '600', color: '#8e8e8e', textTransform: 'uppercase', marginBottom: 6, marginTop: 14 },
  modalInput: { fontSize: 15, color: '#000', borderBottomWidth: 0.5, borderBottomColor: '#dbdbdb', paddingVertical: 8, minHeight: 80 },
  modalInputSingle: { minHeight: 40 },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
    paddingVertical: 12,
  },
  locationValue: { fontSize: 15, color: '#000', flex: 1 },
  locationPlaceholder: { fontSize: 15, color: '#8e8e8e', flex: 1 },
});

export default PostDetailScreen;
