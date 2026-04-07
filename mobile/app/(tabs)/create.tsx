import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../constants/Colors';
import { ART_CATEGORIES } from '../../constants/categories';
import { useCreatePost } from '../../hooks/usePosts';
import { uploadMedia } from '../../services/post.service';
import { useRouter } from 'expo-router';
import { ArtCategory } from '../../types';

export default function CreateScreen() {
  const router = useRouter();
  const createPostMutation = useCreatePost();
  
  const [selectedMedia, setSelectedMedia] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ArtCategory | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const isFormValid = title.trim().length >= 3 && category !== null && selectedMedia.length > 0;

  const pickMedia = async () => {
    // Determine max media logic... If a video is selected, no other media
    // We'll keep it simple: allow multiple media via ImagePicker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: true,
      selectionLimit: 5,
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedMedia(result.assets);
    }
  };

  const handleShare = async () => {
    if (!isFormValid) return;

    try {
      setIsUploading(true);
      
      const uploadedUrls: string[] = [];
      let thumbnailUrl: string | undefined = undefined;

      // Yükleme işlemi
      for (const asset of selectedMedia) {
        const type = asset.type === 'video' ? 'video' : 'image';
        const res = await uploadMedia(asset.uri, type);
        uploadedUrls.push(res.url);
        if (res.thumbnailUrl && !thumbnailUrl) {
          thumbnailUrl = res.thumbnailUrl;
        }
      }

      await createPostMutation.mutateAsync({
        title,
        description,
        category: category!,
        mediaUrls: uploadedUrls,
        thumbnailUrl
      });

      // Başarılı olduğunda
      Alert.alert('Başarılı', 'Gönderi başarıyla paylaşıldı!');
      
      // Reset form
      setSelectedMedia([]);
      setTitle('');
      setDescription('');
      setCategory(null);
      
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Hata', 'Gönderi paylaşılırken bir hata oluştu');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Yeni Gönderi</Text>
        <TouchableOpacity 
          style={[styles.shareButton, !isFormValid && styles.shareButtonDisabled]}
          onPress={handleShare}
          disabled={!isFormValid || isUploading || createPostMutation.isPending}
        >
          {isUploading || createPostMutation.isPending ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text style={styles.shareButtonText}>Paylaş</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Media Selector */}
        <TouchableOpacity style={styles.mediaContainer} onPress={pickMedia}>
          {selectedMedia.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {selectedMedia.map((media, index) => (
                <View key={index} style={styles.mediaPreview}>
                  <Image source={{ uri: media.uri }} style={styles.previewImage} />
                  {media.type === 'video' && (
                    <View style={styles.videoIconOverlay}>
                      <Ionicons name="videocam" size={24} color="#FFF" />
                    </View>
                  )}
                  {/* Small change button overlay */}
                  {index === 0 && (
                    <View style={styles.changeMediaOverlay}>
                       <Text style={styles.changeMediaText}>Değiştir</Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyMedia}>
              <Ionicons name="camera-outline" size={40} color={Colors.light.textSecondary} />
              <Text style={styles.emptyMediaText}>Fotoğraf veya Video Ekle</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.label}>Kategori Seçin</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesList}>
            {ART_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  category === cat.id && styles.categoryChipSelected
                ]}
                onPress={() => setCategory(cat.id as ArtCategory)}
              >
                <Text style={[
                  styles.categoryChipText,
                  category === cat.id && styles.categoryChipTextSelected
                ]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Title Input */}
        <View style={styles.section}>
          <Text style={styles.label}>Eser Başlığı</Text>
          <TextInput
            style={styles.input}
            placeholder="Eserinize bir başlık verin..."
            placeholderTextColor={Colors.light.textSecondary}
            value={title}
            onChangeText={setTitle}
            maxLength={200}
          />
        </View>

        {/* Description Input */}
        <View style={styles.section}>
          <Text style={styles.label}>Eser Açıklaması</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Eseriniz hakkında bir şeyler yazın..."
            placeholderTextColor={Colors.light.textSecondary}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            maxLength={2000}
            textAlignVertical="top"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
  },
  shareButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  shareButtonDisabled: {
    backgroundColor: Colors.light.textSecondary,
    opacity: 0.5,
  },
  shareButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  content: {
    padding: 16,
  },
  mediaContainer: {
    width: '100%',
    height: 250,
    backgroundColor: Colors.light.surface,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
  },
  emptyMedia: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyMediaText: {
    marginTop: 8,
    fontSize: 16,
    color: Colors.light.textSecondary,
    fontWeight: '500',
  },
  mediaPreview: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  videoIconOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 6,
  },
  changeMediaOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  changeMediaText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.textPrimary,
    marginBottom: 8,
  },
  categoriesList: {
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.surface,
  },
  categoryChipSelected: {
    backgroundColor: Colors.light.accent,
    borderColor: Colors.light.accent,
  },
  categoryChipText: {
    color: Colors.light.textPrimary,
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: '#FFF',
  },
  input: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.surface,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: Colors.light.textPrimary,
  },
  textArea: {
    minHeight: 100,
  },
});
