import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Image } from 'expo-image';
import { Colors } from '../constants/Colors';
import { formatDistanceToNow, isAfter, subDays, format } from 'date-fns';
import { tr } from 'date-fns/locale';

interface CommentItemProps {
  comment: any;
  onReply: (comment: any) => void;
  onDelete?: (commentId: string) => void;
  onReport?: (commentId: string) => void;
  currentUserId?: string;
  isReply?: boolean;
}

export default function CommentItem({ 
  comment, 
  onReply, 
  onDelete, 
  onReport,
  currentUserId,
  isReply = false 
}: CommentItemProps) {
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    if (isAfter(date, subDays(new Date(), 7))) {
      return formatDistanceToNow(date, { addSuffix: true, locale: tr });
    }
    return format(date, 'd MMM yyyy', { locale: tr });
  };

  const handleLongPress = () => {
    if (comment.userId === currentUserId && onDelete) {
      Alert.alert(
        'Yorumu Sil',
        'Bu yorumu silmek istediğinize emin misiniz?',
        [
          { text: 'İptal', style: 'cancel' },
          { text: 'Sil', style: 'destructive', onPress: () => onDelete(comment.id) }
        ]
      );
    } else if (onReport) {
      Alert.alert(
        'Yorum Seçenekleri',
        'Bu yorumla ilgili işlem yapın.',
        [
          { text: 'İptal', style: 'cancel' },
          { text: 'Raporla', style: 'destructive', onPress: () => onReport(comment.id) }
        ]
      );
    }
  };

  return (
    <TouchableOpacity 
      style={[styles.container, isReply && styles.replyContainer]} 
      onLongPress={handleLongPress}
      delayLongPress={500}
    >
      <Image 
        source={{ uri: comment.user.avatarUrl || 'https://via.placeholder.com/150' }} 
        style={[styles.avatar, isReply && styles.replyAvatar]} 
      />
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.displayName}>{comment.user.displayName}</Text>
          <Text style={styles.time}>{formatDate(comment.createdAt)}</Text>
        </View>
        <Text style={[styles.text, isReply && styles.replyText]}>{comment.content}</Text>
        
        <TouchableOpacity style={styles.replyButton} onPress={() => onReply(comment)}>
          <Text style={styles.replyButtonText}>↩ Yanıtla</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  replyContainer: {
    marginLeft: 36,
    paddingVertical: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
    backgroundColor: Colors.light.surface,
  },
  replyAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  content: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  displayName: {
    fontWeight: 'bold',
    fontSize: 14,
    color: Colors.light.textPrimary,
    marginRight: 8,
  },
  time: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  text: {
    fontSize: 14,
    color: Colors.light.textPrimary,
    marginBottom: 6,
    lineHeight: 20,
  },
  replyText: {
    fontSize: 13,
  },
  replyButton: {
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  replyButtonText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    fontWeight: '500',
  }
});
