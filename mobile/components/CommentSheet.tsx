import { forwardRef, useCallback, useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { BottomSheetModal, BottomSheetFlatList, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import { postService } from '../services/post.service';
import { useAuthStore } from '../store/authStore';
import { formatRelativeTime } from '../utils/time';

interface CommentSheetProps {
  postId: string | null;
  onCommentAdded?: () => void;
}

export const CommentSheet = forwardRef<BottomSheetModal, CommentSheetProps>(
  ({ postId, onCommentAdded }, ref) => {
    const [comments, setComments] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [inputText, setInputText] = useState('');
    const [sending, setSending] = useState(false);
    const currentUser = useAuthStore((state) => state.user);
    
    const snapPoints = useMemo(() => ['60%', '90%'], []);
    
    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
        />
      ),
      []
    );
    
    const loadComments = async () => {
      if (!postId) return;
      try {
        setLoading(true);
        const result = await postService.getComments(postId);
        setComments(result.data || []);
      } catch (error) {
        console.error('[COMMENTS] Load error:', error);
      } finally {
        setLoading(false);
      }
    };
    
    useEffect(() => {
      if (postId) loadComments();
    }, [postId]);
    
    const handleSend = async () => {
      if (!inputText.trim() || !postId || sending) return;
      
      try {
        setSending(true);
        const newComment = await postService.createComment(postId, inputText.trim());
        setComments((prev) => [newComment, ...prev]);
        setInputText('');
        onCommentAdded?.();
      } catch (error: any) {
        Alert.alert('Hata', error.response?.data?.error || 'Yorum eklenemedi');
      } finally {
        setSending(false);
      }
    };
    
    const handleDelete = async (commentId: string) => {
      Alert.alert('Yorumu sil', 'Bu yorumu silmek istediğinize emin misiniz?', [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await postService.deleteComment(commentId);
              setComments((prev) => prev.filter((c) => c.id !== commentId));
            } catch (error) {
              Alert.alert('Hata', 'Yorum silinemedi');
            }
          },
        },
      ]);
    };
    
    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        enablePanDownToClose
      >
        <View style={styles.container}>
          <Text style={styles.header}>
            Yorumlar {comments.length > 0 && `(${comments.length})`}
          </Text>
          
          {loading ? (
            <ActivityIndicator size="large" color="#1A5276" style={{ marginTop: 40 }} />
          ) : (
            <BottomSheetFlatList
              data={comments}
              keyExtractor={(item) => item.id}
              removeClippedSubviews={true}
              maxToRenderPerBatch={5}
              renderItem={({ item }) => (
                <View style={styles.commentItem}>
                  <Image
                    source={{
                      uri: item.user.avatarUrl || `https://i.pravatar.cc/150?u=${item.user.id}`,
                    }}
                    style={styles.avatar}
                  />
                  <View style={styles.commentContent}>
                    <View style={styles.commentHeader}>
                      <Text style={styles.displayName}>{item.user.displayName}</Text>
                      <Text style={styles.time}>{formatRelativeTime(item.createdAt)}</Text>
                    </View>
                    <Text style={styles.commentText}>{item.content}</Text>
                    {item.user.id === currentUser?.id && (
                      <TouchableOpacity onPress={() => handleDelete(item.id)}>
                        <Text style={styles.deleteButton}>Sil</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Text style={styles.emptyIcon}>💬</Text>
                  <Text style={styles.emptyText}>Henüz yorum yok</Text>
                  <Text style={styles.emptySubtext}>İlk yorumu sen yap!</Text>
                </View>
              }
            />
          )}
          
          <View style={styles.inputContainer}>
            <Image
              source={{
                uri: currentUser?.avatarUrl || `https://i.pravatar.cc/150?u=${currentUser?.id}`,
              }}
              style={styles.inputAvatar}
            />
            <TextInput
              style={styles.input}
              placeholder="Yorum yaz..."
              placeholderTextColor="#95A5A6"
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              style={[styles.sendButton, (!inputText.trim() || sending) && styles.sendButtonDisabled]}
              onPress={handleSend}
              disabled={!inputText.trim() || sending}
            >
              {sending ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.sendText}>Gönder</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetModal>
    );
  }
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2C3E50',
    textAlign: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  listContent: { padding: 16 },
  commentItem: { flexDirection: 'row', marginBottom: 16 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F0F0F0' },
  commentContent: { flex: 1, marginLeft: 12 },
  commentHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  displayName: { fontSize: 14, fontWeight: '600', color: '#2C3E50' },
  time: { fontSize: 11, color: '#95A5A6' },
  commentText: { fontSize: 14, color: '#2C3E50', lineHeight: 20, marginTop: 2 },
  deleteButton: { fontSize: 12, color: '#E74C3C', marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#2C3E50' },
  emptySubtext: { fontSize: 13, color: '#7F8C8D', marginTop: 4 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 8,
  },
  inputAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F0F0F0' },
  input: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#1A5276',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sendButtonDisabled: { opacity: 0.5 },
  sendText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
