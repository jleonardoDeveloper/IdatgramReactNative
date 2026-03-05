/**
 * Pantalla de Detalle de Post
 */

import React, { useEffect, useState } from 'react';
import { View, ScrollView, Image, TouchableOpacity, Text, Dimensions, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { getPostWithUser } from '../../database/postRepository';
import { getPostComments } from '../../database/commentRepository';
import type { CommentWithUser } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { Avatar, LoadingSpinner, EmptyState } from '../../components/UI';

const { width } = Dimensions.get('window');

const PostDetailScreen = ({ route }: any) => {
  const { postId } = route.params;
  const [post, setPost] = useState<any>(null);
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigation = useNavigation<any>();
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    loadPost();
  }, [postId]);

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
          <TouchableOpacity>
            <Ionicons name="ellipsis-horizontal" size={22} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Image */}
        <Image source={{ uri: post.imageUrl }} style={styles.postImage} />

        {/* Action bar */}
        <View style={styles.actionBar}>
          <View style={styles.actionLeft}>
            <TouchableOpacity>
              <Ionicons
                name={post.isLiked ? 'heart' : 'heart-outline'}
                size={26}
                color={post.isLiked ? '#ED4956' : '#000'}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionIcon}>
              <Ionicons name="chatbubble-outline" size={24} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity>
              <Ionicons name="paper-plane-outline" size={24} color="#000" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity>
            <Ionicons name={post.isSaved ? 'bookmark' : 'bookmark-outline'} size={24} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Likes + caption */}
        <View style={styles.likesWrap}>
          <TouchableOpacity onPress={() => navigation.navigate('Likes', { postId: post.id })}>
            <Text style={styles.likesText}>
              {post.likesCount} Me gusta{post.likesCount !== 1 ? 's' : ''}
            </Text>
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
});

export default PostDetailScreen;
