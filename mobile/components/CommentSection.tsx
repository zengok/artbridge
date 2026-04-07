import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, FlatList } from 'react-native';
import BottomSheet, { BottomSheetBackdrop, BottomSheetFlatList } from '@gorhom/bottom-sheet';
import { usePostComments, useCreateComment, useDeleteComment } from '../hooks/useComments';
import { useMyProfile } from '../hooks/useUser';
import CommentItem from './CommentItem';
import { Colors } from '../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import api from '../services/api';

interface CommentSectionProps {
  postId: string;
  isVisible: boolean;
  onClose: () => void;
}

export default function CommentSection({ postId, isVisible, onClose }: CommentSectionProps) {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['60%', '90%'], []);
  
  const { data: currentUser } = useMyProfile();
  const { data: commentsData, fetchNextPage, hasNextPage, isLoading } = usePostComments(postId);
  const createCommentMutation = useCreateComment(postId);
  const deleteCommentMutation = useDeleteComment(postId);
  
  const [inputText, setInputText] = useState('');
  const [replyingTo, setReplyingTo] = useState<any>(null);

  const handleSheetChanges = useCallback((index: number) => {
    if (index === -1) {
      onClose();
    }
  }, [onClose]);

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    []
  );

  // If not visible, don't mount the sheet at all (or you could control via index)
  if (!isVisible) return null;

  const handleReply = (comment: any) => {
    setReplyingTo(comment);
    setInputText(`@${comment.user.username} `);
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
    setInputText('');
  };

  const handleSubmit = async () => {
    if (inputText.trim().length === 0) return;
    
    // Parent ID is either the comment being replied to, or undefined
    const parentId = replyingTo ? (replyingTo.parentId || replyingTo.id) : undefined;
    
    await createCommentMutation.mutateAsync({ content: inputText.trim(), parentId });
    setInputText('');
    setReplyingTo(null);
  };

  const handleDelete = (commentId: string) => {
    deleteCommentMutation.mutate(commentId);
  };

  const handleReport = async (commentId: string) => {
    // Basic implementation for reporting a comment
    try {
      await api.post(`/comments/${commentId}/report`, { reason: 'SPAM' });
      alert('Yorum raporlandı');
    } catch(e) {
      alert('Raporlanamadı');
    }
  };

  // Flatten the comments for the flatlist
  const comments = commentsData?.pages.flatMap(p => p.data) || [];

  const renderItem = ({ item }: { item: any }) => (
    <View>
      <CommentItem 
        comment={item} 
        onReply={handleReply} 
        onDelete={handleDelete}
        onReport={handleReport}
        currentUserId={currentUser?.id}
      />
      {item.replies?.map((reply: any) => (
        <CommentItem 
          key={reply.id} 
          comment={reply} 
          isReply 
          onReply={handleReply} 
          onDelete={handleDelete}
          onReport={handleReport}
          currentUserId={currentUser?.id}
        />
      ))}
      {item.replyCount > 3 && (
        <TouchableOpacity style={styles.viewMoreReplies}>
          <Text style={styles.viewMoreRepliesText}>Tüm {item.replyCount} yanıtı gör</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={0}
      snapPoints={snapPoints}
      onChange={handleSheetChanges}
      backdropComponent={renderBackdrop}
      enablePanDownToClose
      backgroundStyle={styles.bottomSheetBackground}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Yorumlar</Text>
      </View>
      
      <BottomSheetFlatList
        data={comments}
        keyExtractor={(i: any) => i.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        onEndReached={() => hasNextPage && fetchNextPage()}
        ListEmptyComponent={() => (
          <Text style={styles.emptyText}>{isLoading ? 'Yükleniyor...' : 'Henüz yorum yok. İlk yorumu sen yap!'}</Text>
        )}
      />

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputContainer}>
          {replyingTo && (
            <View style={styles.replyingToIndicator}>
              <Text style={styles.replyingToText}>↩ {replyingTo.user.displayName} kullanıcısına yanıt</Text>
              <TouchableOpacity onPress={handleCancelReply}>
                <Ionicons name="close-circle" size={16} color={Colors.light.textSecondary} />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.inputRow}>
            <Image 
              source={{ uri: currentUser?.avatarUrl || 'https://via.placeholder.com/150' }} 
              style={styles.inputAvatar} 
            />
            <TextInput
              style={styles.input}
              placeholder="Yorum yaz..."
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity 
              style={styles.sendButton} 
              onPress={handleSubmit}
              disabled={inputText.trim().length === 0 || createCommentMutation.isPending}
            >
              <Text style={[
                styles.sendButtonText, 
                (inputText.trim().length === 0 || createCommentMutation.isPending) && styles.sendButtonTextDisabled
              ]}>
                Gönder
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  bottomSheetBackground: {
    backgroundColor: Colors.light.background,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
  },
  headerTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    color: Colors.light.textPrimary,
  },
  listContent: {
    paddingBottom: 20,
  },
  viewMoreReplies: {
    marginLeft: 66,
    paddingVertical: 4,
  },
  viewMoreRepliesText: {
    color: Colors.light.secondary,
    fontWeight: '600',
    fontSize: 13,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: Colors.light.textSecondary,
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.light.surface,
    backgroundColor: Colors.light.background,
  },
  replyingToIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.light.surface,
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  replyingToText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
    backgroundColor: Colors.light.surface,
    marginBottom: 4,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: Colors.light.surface,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 14,
    color: Colors.light.textPrimary,
  },
  sendButton: {
    marginLeft: 12,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  sendButtonText: {
    color: Colors.light.primary,
    fontWeight: 'bold',
    fontSize: 15,
  },
  sendButtonTextDisabled: {
    color: Colors.light.textSecondary,
    opacity: 0.5,
  }
});
