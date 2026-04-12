/**
 * Pantalla de Comentarios
 */

import React, { useEffect, useState } from 'react';
import { View, FlatList, TextInput, TouchableOpacity, Text, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getPostComments, createComment, updateComment, deleteComment } from '../../database/commentRepository';
import type { Comment, CommentWithUser } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { Avatar, LoadingSpinner, EmptyState } from '../../components/UI';

const CommentsScreen = ({ route, navigation }: any) => {
  const { postId } = route.params;
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    loadComments();
  }, [postId]);

  const handleLongPressComment = (item: CommentWithUser) => {
    if (item.userId !== user?.id) return;
    Alert.alert('Comentario', undefined, [
      {
        text: 'Editar',
        onPress: () => {
          setEditingCommentId(item.id);
          setEditingText(item.text);
        },
      },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Eliminar comentario', '¿Eliminar este comentario?', [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Eliminar',
              style: 'destructive',
              onPress: async () => {
                try {
                  await deleteComment(item.id);
                  setComments(prev => prev.filter(c => c.id !== item.id));
                  if (isSupabaseConfigured()) {
                    supabase.from('comments').delete().eq('id', item.id)
                      .then(({ error }) => { if (error) console.error('Remote comment delete failed:', error.message); });
                  }
                } catch (err) {
                  console.error('Error deleting comment:', err);
                }
              },
            },
          ]),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const handleSaveEdit = async () => {
    if (!editingCommentId || !editingText.trim()) return;
    const trimmed = editingText.trim();
    try {
      await updateComment(editingCommentId, { text: trimmed });
      setComments(prev =>
        prev.map(c => c.id === editingCommentId ? { ...c, text: trimmed } : c),
      );
      if (isSupabaseConfigured()) {
        supabase.from('comments').update({ text: trimmed, updated_at: new Date().toISOString() })
          .eq('id', editingCommentId)
          .then(({ error }) => { if (error) console.error('Remote comment update failed:', error.message); });
      }
    } catch (err) {
      console.error('Error editing comment:', err);
    } finally {
      setEditingCommentId(null);
      setEditingText('');
    }
  };

  const handlePostComment = async () => {
    if (!commentText.trim() || !user || isPosting) return;

    const newComment: Comment = {
      id: String(Date.now()),
      postId,
      userId: user.id,
      text: commentText.trim(),
      likesCount: 0,
      repliesCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setIsPosting(true);
    try {
      await createComment(newComment);

      // Sync to Supabase in the background
      if (isSupabaseConfigured()) {
        supabase.from('comments').insert({
          id: newComment.id,
          post_id: newComment.postId,
          user_id: newComment.userId,
          text: newComment.text,
          likes_count: 0,
          replies_count: 0,
        }).then(({ error }) => {
          if (error) console.error('Remote comment sync failed:', error.message);
        });
      }

      setCommentText('');
      // Add the new comment to the top of the list immediately,
      // without waiting for a full reload from the database.
      const commentWithUser: CommentWithUser = {
        ...newComment,
        user,
        isLiked: false,
      };
      setComments(prev => [commentWithUser, ...prev]);
    } catch (err) {
      console.error('Error posting comment:', err);
    } finally {
      setIsPosting(false);
    }
  };

  const loadComments = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const data = await getPostComments(postId, user.id, 50);
      setComments(data);
    } catch (err) {
      console.error('Error loading comments:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={28} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Comentarios</Text>
        <View style={styles.headerBtn} />
      </View>

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={comments}
          renderItem={({ item }) => (
            <TouchableOpacity
              onLongPress={() => handleLongPressComment(item)}
              activeOpacity={item.userId === user?.id ? 0.7 : 1}
              delayLongPress={400}
            >
              <View style={styles.commentRow}>
                <Avatar source={item.user.profileImageUrl} size="md" />
                <View style={styles.commentContent}>
                  <Text style={styles.commentText}>
                    <Text style={styles.commentUsername}>{item.user.username} </Text>
                    {item.text}
                  </Text>
                  <Text style={styles.commentTime}>
                    {new Date(item.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                {item.userId === user?.id && (
                  <Ionicons name="ellipsis-horizontal" size={16} color="#8e8e8e" />
                )}
              </View>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <EmptyState
              icon="chatbubble-outline"
              title="Sin comentarios"
              message="Sé el primero en comentar"
            />
          }
        />
      )}

      {/* Comment input — or inline edit mode */}
      {editingCommentId ? (
        <View style={styles.inputRow}>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={editingText}
              onChangeText={setEditingText}
              autoFocus
              multiline
            />
          </View>
          <TouchableOpacity onPress={() => { setEditingCommentId(null); setEditingText(''); }}>
            <Text style={styles.cancelBtn}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSaveEdit} disabled={!editingText.trim()}>
            <Text style={[styles.postBtn, !editingText.trim() && { opacity: 0.4 }]}>Guardar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.inputRow}>
          <Avatar source={user?.profileImageUrl} size="sm" />
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              placeholder="Añade un comentario..."
              placeholderTextColor="#8e8e8e"
              value={commentText}
              onChangeText={setCommentText}
              multiline
            />
          </View>
          <TouchableOpacity
            onPress={handlePostComment}
            disabled={!commentText.trim() || isPosting}
          >
            <Text style={[styles.postBtn, (!commentText.trim() || isPosting) && { opacity: 0.4 }]}>
              {isPosting ? 'Publicando...' : 'Publicar'}
            </Text>
          </TouchableOpacity>
        </View>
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
  headerBtn: { width: 36 },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#000' },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
    gap: 10,
  },
  commentContent: { flex: 1 },
  commentUsername: { fontWeight: '600', color: '#000', fontSize: 14 },
  commentText: { fontSize: 14, color: '#000', lineHeight: 20 },
  commentTime: { fontSize: 12, color: '#8e8e8e', marginTop: 4 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 0.5,
    borderTopColor: '#dbdbdb',
    gap: 12,
  },
  inputWrap: {
    flex: 1,
    backgroundColor: '#fafafa',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 0.5,
    borderColor: '#dbdbdb',
  },
  input: { fontSize: 14, color: '#000', minHeight: 20, maxHeight: 80 },
  postBtn: { color: '#3797EF', fontWeight: '600', fontSize: 14 },
  cancelBtn: { color: '#8e8e8e', fontSize: 14 },
});

export default CommentsScreen;
