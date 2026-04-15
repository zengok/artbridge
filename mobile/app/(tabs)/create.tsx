import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { postService } from '../../services/post.service';
import { CATEGORIES, ArtCategory } from '../../types';

export default function CreateScreen() {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [category, setCategory] = useState<ArtCategory | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const pickImage = async () => {
    // İzin iste
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'İzin Gerekli',
        'Fotoğraflarınıza erişim izni vermeniz gerekiyor.'
      );
      return;
    }
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };
  
  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Kamera erişim izni gerekiyor.');
      return;
    }
    
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };
  
  const showImageOptions = () => {
    Alert.alert(
      'Medya Ekle',
      'Bir kaynak seçin',
      [
        { text: 'Galeri', onPress: pickImage },
        { text: 'Kamera', onPress: takePhoto },
        { text: 'İptal', style: 'cancel' },
      ]
    );
  };
  
  const resetForm = () => {
    setImageUri(null);
    setCategory(null);
    setTitle('');
    setDescription('');
    setUploadProgress(0);
  };
  
  const handleSubmit = async () => {
    if (!imageUri) {
      Alert.alert('Eksik Bilgi', 'Lütfen bir medya seçin');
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
    setUploadProgress(20);
    
    try {
      // 1. Medya yükle
      console.log('[CREATE] Uploading media...');
      setUploadProgress(40);
      const uploadResult = await postService.uploadMedia(imageUri, 'image');
      
      console.log('[CREATE] Upload complete:', uploadResult.url);
      setUploadProgress(70);
      
      // 2. Gönderi oluştur
      console.log('[CREATE] Creating post...');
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
      Alert.alert(
        'Hata',
        error.response?.data?.error || 'Gönderi oluşturulamadı'
      );
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Yeni Gönderi</Text>
          <TouchableOpacity
            style={[
              styles.submitButton,
              (!imageUri || !category || !title || loading) && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!imageUri || !category || !title || loading}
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
        >
          {/* Medya Seçimi */}
          <TouchableOpacity
            style={styles.mediaContainer}
            onPress={showImageOptions}
            disabled={loading}
          >
            {imageUri ? (
              <>
                <Image source={{ uri: imageUri }} style={styles.mediaPreview} />
                <View style={styles.mediaOverlay}>
                  <Text style={styles.mediaOverlayText}>Değiştir</Text>
                </View>
              </>
            ) : (
              <View style={styles.mediaPlaceholder}>
                <Text style={styles.mediaPlaceholderIcon}>📷</Text>
                <Text style={styles.mediaPlaceholderText}>
                  Fotoğraf Ekle
                </Text>
                <Text style={styles.mediaPlaceholderSubtext}>
                  Galeriden seç veya kameradan çek
                </Text>
              </View>
            )}
          </TouchableOpacity>
          
          {/* Loading Progress */}
          {loading && uploadProgress > 0 && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${uploadProgress}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {uploadProgress < 70 ? 'Yükleniyor...' : 'Paylaşılıyor...'}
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
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2C3E50',
  },
  submitButton: {
    backgroundColor: '#1A5276',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#BDC3C7',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  mediaContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F8F9FA',
    marginBottom: 24,
  },
  mediaPreview: {
    width: '100%',
    height: '100%',
  },
  mediaOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  mediaOverlayText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  mediaPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 12,
  },
  mediaPlaceholderIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  mediaPlaceholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 4,
  },
  mediaPlaceholderSubtext: {
    fontSize: 13,
    color: '#7F8C8D',
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1A5276',
    borderRadius: 3,
  },
  progressText: {
    marginTop: 8,
    fontSize: 13,
    color: '#7F8C8D',
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
    marginTop: 8,
  },
  categoriesContainer: {
    paddingVertical: 4,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F8F9FA',
    marginRight: 8,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2C3E50',
  },
  categoryChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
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
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  charCount: {
    fontSize: 11,
    color: '#95A5A6',
    textAlign: 'right',
    marginTop: 4,
    marginBottom: 12,
  },
});
