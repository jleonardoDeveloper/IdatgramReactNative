/**
 * Pantalla de Comentarios
 */

import React, { useEffect, useState } from 'react';
import { View, FlatList, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getPostComments } from '../../database/commentRepository';
import type { CommentWithUser } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { Avatar, LoadingSpinner, EmptyState } from '../../components/UI';

const CommentsScreen = ({ route, navigation }: any) => {
  const { postId } = route.params;
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    loadComments();
  }, [postId]);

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
            </View>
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

      {/* Comment input */}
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
        <TouchableOpacity>
          <Text style={styles.postBtn}>Publicar</Text>
        </TouchableOpacity>
      </View>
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
});

export default CommentsScreen;
