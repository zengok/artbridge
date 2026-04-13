import { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Video, ResizeMode } from 'expo-av';
import { router } from 'expo-router';
import { postService } from '../../services/post.service';
import { CATEGORIES, ArtCategory } from '../../types';

type MediaSelection = {
  uri: string;
  type: 'image' | 'video';
  mimeType: string;
  fileSize?: number;
  duration?: number; // ms cinsinden video süresi
};

export default function CreateScreen() {
  const [media, setMedia] = useState<MediaSelection | null>(null);
  const [category, setCategory] = useState<ArtCategory | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const videoRef = useRef<any>(null);

  const pickFromLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Medya kütüphanenize erişim izni vermeniz gerekiyor.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All, // Hem fotoğraf hem video
      allowsEditing: false,
      quality: 0.85,
      videoMaxDuration: 180, // 3 dakika
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const isVideo = asset.type === 'video';

      // Boyut kontrolü (client tarafında erken hata)
      if (asset.fileSize) {
        const maxSize = isVideo ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
        if (asset.fileSize > maxSize) {
          Alert.alert(
            'Dosya Çok Büyük',
            isVideo
              ? 'Video boyutu 100MB\'dan küçük olmalıdır.'
              : 'Fotoğraf boyutu 10MB\'dan küçük olmalıdır.'
          );
          return;
        }
      }

      const filename = asset.uri.split('/').pop() || '';
      const ext = filename.split('.').pop()?.toLowerCase() || '';
      const mimeMap: Record<string, string> = {
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
        mp4: 'video/mp4',
        mov: 'video/quicktime',
      };

      setMedia({
        uri: asset.uri,
        type: isVideo ? 'video' : 'image',
        mimeType: mimeMap[ext] || (isVideo ? 'video/mp4' : 'image/jpeg'),
        fileSize: asset.fileSize,
        duration: asset.duration ?? undefined,
      });
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Kamera erişim izni gerekiyor.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setMedia({
        uri: asset.uri,
        type: 'image',
        mimeType: 'image/jpeg',
        fileSize: asset.fileSize,
      });
    }
  };

  const recordVideo = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Kamera erişim izni gerekiyor.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      videoMaxDuration: 180,
      quality: ImagePicker.UIImagePickerControllerQualityType.Medium,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];

      if (asset.fileSize && asset.fileSize > 100 * 1024 * 1024) {
        Alert.alert('Video Çok Büyük', 'Video boyutu 100MB\'dan küçük olmalıdır.');
        return;
      }

      setMedia({
        uri: asset.uri,
        type: 'video',
        mimeType: 'video/mp4',
        fileSize: asset.fileSize,
        duration: asset.duration ?? undefined,
      });
    }
  };

  const showMediaOptions = () => {
    Alert.alert('Medya Ekle', 'Kaynak seçin', [
      { text: 'Galeri / Kütüphane', onPress: pickFromLibrary },
      { text: 'Fotoğraf Çek', onPress: takePhoto },
      { text: 'Video Kaydet', onPress: recordVideo },
      { text: 'İptal', style: 'cancel' },
    ]);
  };

  const resetForm = () => {
    setMedia(null);
    setCategory(null);
    setTitle('');
    setDescription('');
    setUploadProgress(0);
  };

  const formatDuration = (ms?: number) => {
    if (!ms) return '';
    const secs = Math.round(ms / 1000);
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async () => {
    if (!media) {
      Alert.alert('Eksik Bilgi', 'Lütfen bir fotoğraf veya video seçin');
      return;
    }
    if (!category) {
      Alert.alert('Eksik Bilgi', 'Lütfen bir kategori seçin');
      return;
    }
    if (!title.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen bir başlık girin');
      return;
    }
    if (title.trim().length < 3) {
      Alert.alert('Hata', 'Başlık en az 3 karakter olmalı');
      return;
    }

    setLoading(true);
    setUploadProgress(10);

    try {
      // Medya yükle (S3 presigned URL veya Cloudinary fallback)
      setUploadProgress(30);
      const uploadResult = await postService.uploadMedia(media.uri, media.type);
      setUploadProgress(75);

      // Gönderi oluştur
      await postService.createPost({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        mediaUrls: [uploadResult.url],
        thumbnailUrl: uploadResult.thumbnailUrl,
        mediaType: uploadResult.mediaType,
      });

      setUploadProgress(100);

      Alert.alert('Başarılı! 🎉', 'Gönderin paylaşıldı!', [
        {
          text: 'Tamam',
          onPress: () => {
            resetForm();
            router.replace('/(tabs)');
          },
        },
      ]);
    } catch (error: any) {
      console.error('[CREATE ERROR]', error);
      Alert.alert('Hata', error.response?.data?.error || error.message || 'Gönderi oluşturulamadı');
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const isSubmitDisabled = !media || !category || !title || loading;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Yeni Gönderi</Text>
          <TouchableOpacity
            style={[styles.submitButton, isSubmitDisabled && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitDisabled}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>Paylaş</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Medya Seçimi */}
          <TouchableOpacity
            style={styles.mediaContainer}
            onPress={media ? showMediaOptions : showMediaOptions}
            disabled={loading}
            activeOpacity={0.85}
          >
            {media ? (
              <>
                {media.type === 'video' ? (
                  <Video
                    ref={videoRef}
                    source={{ uri: media.uri }}
                    style={styles.mediaPreview}
                    resizeMode={ResizeMode.COVER}
                    isLooping
                    shouldPlay={false}
                    isMuted
                  />
                ) : (
                  <Image source={{ uri: media.uri }} style={styles.mediaPreview} />
                )}

                {/* Tip rozeti */}
                <View style={styles.mediaTypeBadge}>
                  <Text style={styles.mediaTypeBadgeText}>
                    {media.type === 'video' ? `🎬 ${formatDuration(media.duration)}` : '📷'}
                  </Text>
                </View>

                <View style={styles.mediaOverlay}>
                  <Text style={styles.mediaOverlayText}>Değiştir</Text>
                </View>
              </>
            ) : (
              <View style={styles.mediaPlaceholder}>
                <Text style={styles.mediaPlaceholderIcon}>🎨</Text>
                <Text style={styles.mediaPlaceholderText}>Medya Ekle</Text>
                <Text style={styles.mediaPlaceholderSubtext}>
                  Fotoğraf (max 10MB) veya Video (max 100MB)
                </Text>
                <Text style={styles.mediaFormatHint}>JPG · PNG · WEBP · MP4 · MOV</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Upload Progress */}
          {loading && uploadProgress > 0 && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${uploadProgress}%` as any }]} />
              </View>
              <Text style={styles.progressText}>
                {uploadProgress < 30
                  ? 'Hazırlanıyor...'
                  : uploadProgress < 75
                  ? media?.type === 'video'
                    ? 'Video yükleniyor... (bu biraz sürebilir)'
                    : 'Fotoğraf yükleniyor...'
                  : 'Gönderi oluşturuluyor...'}
              </Text>
            </View>
          )}

          {/* Kategori Seçimi */}
          <Text style={styles.label}>Kategori</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesContainer}
          >
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.value}
                style={[
                  styles.categoryChip,
                  category === cat.value && {
                    backgroundColor: cat.color,
                    borderColor: cat.color,
                  },
                ]}
                onPress={() => setCategory(cat.value)}
                disabled={loading}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    category === cat.value && styles.categoryChipTextSelected,
                  ]}
                >
                  {cat.icon} {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Başlık */}
          <Text style={styles.label}>Başlık</Text>
          <TextInput
            style={styles.input}
            placeholder="Eserinize bir başlık verin..."
            placeholderTextColor="#95A5A6"
            value={title}
            onChangeText={setTitle}
            maxLength={200}
            editable={!loading}
          />
          <Text style={styles.charCount}>{title.length}/200</Text>

          {/* Açıklama */}
          <Text style={styles.label}>Açıklama (opsiyonel)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Eseriniz hakkında bir şeyler yazın..."
            placeholderTextColor="#95A5A6"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            maxLength={2000}
            textAlignVertical="top"
            editable={!loading}
          />
          <Text style={styles.charCount}>{description.length}/2000</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#2C3E50' },
  submitButton: {
    backgroundColor: '#1A5276',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
  },
  submitButtonDisabled: { backgroundColor: '#BDC3C7' },
  submitButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  scrollView: { flex: 1 },
  content: { padding: 16 },

  // Medya alanı
  mediaContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F8F9FA',
    marginBottom: 24,
  },
  mediaPreview: { width: '100%', height: '100%' },
  mediaTypeBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  mediaTypeBadgeText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  mediaOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  mediaOverlayText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  mediaPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 12,
    gap: 6,
  },
  mediaPlaceholderIcon: { fontSize: 48, marginBottom: 4 },
  mediaPlaceholderText: { fontSize: 16, fontWeight: '600', color: '#2C3E50' },
  mediaPlaceholderSubtext: { fontSize: 13, color: '#7F8C8D', textAlign: 'center', paddingHorizontal: 16 },
  mediaFormatHint: { fontSize: 11, color: '#BDC3C7', marginTop: 4 },

  // Progress
  progressContainer: { marginBottom: 20 },
  progressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#1A5276', borderRadius: 3 },
  progressText: { marginTop: 8, fontSize: 13, color: '#7F8C8D', textAlign: 'center' },

  // Form
  label: { fontSize: 14, fontWeight: '600', color: '#2C3E50', marginBottom: 8, marginTop: 8 },
  categoriesContainer: { paddingVertical: 4, gap: 8 },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F8F9FA',
    marginRight: 8,
  },
  categoryChipText: { fontSize: 14, fontWeight: '500', color: '#2C3E50' },
  categoryChipTextSelected: { color: '#FFFFFF', fontWeight: '600' },
  input: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#2C3E50',
  },
  textArea: { minHeight: 100, paddingTop: 12 },
  charCount: { fontSize: 11, color: '#95A5A6', textAlign: 'right', marginTop: 4, marginBottom: 12 },
});
