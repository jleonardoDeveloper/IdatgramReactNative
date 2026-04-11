/**
 * Componentes de UI Reutilizables - Instagram style
 */

import React, { useState } from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Header con botón atrás
 */
export const Header = ({
  title,
  showBack = true,
  rightComponent,
}: any) => {
  const navigation = useNavigation();

  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        {showBack ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerSide}>
            <Ionicons name="chevron-back" size={28} color="#000" />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSide} />
        )}

        <Text style={styles.headerTitle}>{title}</Text>

        {rightComponent ? rightComponent : <View style={styles.headerSide} />}
      </View>
    </View>
  );
};

/**
 * Avatar de usuario
 */
export const Avatar = ({ source, size = 'md', onPress }: any) => {
  const sizeValue: Record<string,number> = { sm: 32, md: 44, lg: 56, xl: 86 };
  const px = sizeValue[size] ?? 44;
  const [isLoading, setIsLoading] = useState(!!source);

  const imgStyle = { width: px, height: px, borderRadius: px / 2, backgroundColor: '#dbdbdb' as const };

  const content = source ? (
    <View style={[imgStyle, { overflow: 'hidden' }]}>
      <Image
        source={typeof source === 'string' ? { uri: source } : source}
        style={imgStyle}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
      />
      {isLoading && (
        <View style={[StyleSheet.absoluteFillObject, styles.avatarPlaceholder]}>
          <ActivityIndicator size="small" color="#bbb" />
        </View>
      )}
    </View>
  ) : (
    <View style={[imgStyle, styles.avatarPlaceholder]}>
      <Ionicons name="person" size={Math.round(px * 0.55)} color="#999" />
    </View>
  );

  if (onPress) return <TouchableOpacity onPress={onPress}>{content}</TouchableOpacity>;
  return content;
};

/**
 * Botón principal
 */
export const Button = ({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  size = 'md',
}: any) => {
  const sizeMap: any = { sm: { paddingHorizontal: 12, paddingVertical: 6 }, md: { paddingHorizontal: 16, paddingVertical: 9 }, lg: { paddingHorizontal: 24, paddingVertical: 14 } };
  const variantMap: any = { primary: { backgroundColor: '#3797EF' }, secondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dbdbdb' }, danger: { backgroundColor: '#ED4956' } };
  const textColor = variant === 'secondary' ? '#000' : '#fff';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.button, sizeMap[size], variantMap[variant], disabled && { opacity: 0.5 }]}
    >
      {loading ? <ActivityIndicator color={textColor} /> : <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>}
    </TouchableOpacity>
  );
};

/**
 * Card de post (estilo Instagram)
 */
export const PostCard = ({ post, onPress, onLike, onComment, onShare, onMore }: any) => {
  const [imageLoading, setImageLoading] = useState(true);

  return (
  <View style={styles.postCard}>
    {/* Header */}
    <View style={styles.postHeader}>
      <View style={styles.postHeaderLeft}>
        <Avatar source={post.user?.profileImageUrl} size="sm" />
        <View style={styles.postHeaderText}>
          <Text style={styles.postUsername}>{post.user?.username || post.user?.displayName}</Text>
          {post.location ? <Text style={styles.postLocation}>{post.location}</Text> : null}
        </View>
      </View>
      <TouchableOpacity onPress={onMore}>
        <Ionicons name="ellipsis-horizontal" size={20} color="#000" />
      </TouchableOpacity>
    </View>

    {/* Image */}
    <TouchableOpacity onPress={onPress} activeOpacity={0.95}>
      <View style={styles.postImageContainer}>
        {imageLoading && <View style={styles.imagePlaceholder} />}
        <Image
          source={{ uri: post.imageUrl }}
          style={styles.postImage}
          resizeMode="cover"
          onLoadEnd={() => setImageLoading(false)}
        />
      </View>
    </TouchableOpacity>

    {/* Actions */}
    <View style={styles.postActions}>
      <View style={styles.postActionsLeft}>
        <TouchableOpacity onPress={onLike} style={styles.postActionBtn}>
          <Ionicons name={post.isLiked ? 'heart' : 'heart-outline'} size={26} color={post.isLiked ? '#ED4956' : '#000'} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onComment} style={styles.postActionBtn}>
          <Ionicons name="chatbubble-outline" size={24} color="#000" />
        </TouchableOpacity>
        <TouchableOpacity onPress={onShare} style={styles.postActionBtn}>
          <Ionicons name="paper-plane-outline" size={24} color="#000" />
        </TouchableOpacity>
      </View>
      <TouchableOpacity>
        <Ionicons name={post.isSaved ? 'bookmark' : 'bookmark-outline'} size={24} color="#000" />
      </TouchableOpacity>
    </View>

    {/* Info */}
    <View style={styles.postInfo}>
      {post.likesCount > 0 && (
        <Text style={styles.postLikes}>{post.likesCount} {post.likesCount === 1 ? 'Me gusta' : 'Me gustas'}</Text>
      )}
      {post.caption ? (
        <Text style={styles.postCaption}>
          <Text style={styles.postCaptionUser}>{post.user?.username || post.user?.displayName} </Text>
          {post.caption}
        </Text>
      ) : null}
      {post.commentsCount > 0 && (
        <TouchableOpacity onPress={onComment}>
          <Text style={styles.postViewComments}>Ver {post.commentsCount} {post.commentsCount === 1 ? 'comentario' : 'comentarios'}</Text>
        </TouchableOpacity>
      )}
    </View>
  </View>
  );
};

/**
 * Loading spinner
 */
export const LoadingSpinner = ({ color = '#3797EF' }: any) => (
  <View style={styles.centered}>
    <ActivityIndicator size="large" color={color} />
  </View>
);

/**
 * Empty state
 */
export const EmptyState = ({ icon = 'images-outline', title = 'Sin resultados', message = '' }: any) => (
  <View style={styles.emptyState}>
    <Ionicons name={icon as any} size={60} color="#dbdbdb" />
    <Text style={styles.emptyTitle}>{title}</Text>
    {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  header: { backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#dbdbdb', paddingHorizontal: 12, paddingVertical: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerSide: { width: 36, alignItems: 'flex-start' },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#000' },
  avatarPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  button: { borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 14, fontWeight: '600' },
  postCard: { backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#dbdbdb' },
  postImageContainer: { width: SCREEN_WIDTH, height: SCREEN_WIDTH, backgroundColor: '#efefef' },
  imagePlaceholder: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#e0e0e0' },
  postHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  postHeaderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  postHeaderText: { marginLeft: 10 },
  postUsername: { fontSize: 13, fontWeight: '600', color: '#000' },
  postLocation: { fontSize: 11, color: '#8e8e8e', marginTop: 1 },
  postImage: { width: SCREEN_WIDTH, height: SCREEN_WIDTH },
  postActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  postActionsLeft: { flexDirection: 'row', alignItems: 'center' },
  postActionBtn: { marginRight: 16 },
  postInfo: { paddingHorizontal: 12, paddingBottom: 12 },
  postLikes: { fontSize: 13, fontWeight: '600', color: '#000', marginBottom: 3 },
  postCaption: { fontSize: 13, color: '#000', lineHeight: 18, marginBottom: 3 },
  postCaptionUser: { fontWeight: '600' },
  postViewComments: { fontSize: 13, color: '#8e8e8e', marginTop: 2 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#000', marginTop: 16 },
  emptyMessage: { fontSize: 13, color: '#8e8e8e', textAlign: 'center', marginTop: 8 },
});

