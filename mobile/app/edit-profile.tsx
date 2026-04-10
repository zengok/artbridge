import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Image, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { userService } from '../services/user.service';
import { postService } from '../services/post.service';
import { useAuthStore } from '../store/authStore';

export default function EditProfileScreen() {
  const { user } = useAuthStore();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  
  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Galeri izni gerekiyor');
      return;
    }
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    
    if (!result.canceled && result.assets[0]) {
      try {
        setSaving(true);
        const uploaded = await postService.uploadMedia(result.assets[0].uri, 'image');
        setAvatarUrl(uploaded.url);
      } catch (error) {
        Alert.alert('Hata', 'Fotoğraf yüklenemedi');
      } finally {
        setSaving(false);
      }
    }
  };
  
  const handleSave = async () => {
    if (!displayName.trim() || displayName.length < 2) {
      Alert.alert('Hata', 'İsim en az 2 karakter olmalı');
      return;
    }
    
    try {
      setSaving(true);
      await userService.updateProfile({
        displayName: displayName.trim(),
        bio: bio.trim() || undefined,
        avatarUrl: avatarUrl || undefined,
      });
      Alert.alert('Başarılı', 'Profilin güncellendi!', [
        { text: 'Tamam', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert('Hata', error.response?.data?.error || 'Güncellenemedi');
    } finally {
      setSaving(false);
    }
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Geri</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profili Düzenle</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          <Text style={[styles.saveButton, saving && { opacity: 0.5 }]}>
            {saving ? '...' : 'Kaydet'}
          </Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity style={styles.avatarContainer} onPress={pickAvatar}>
          <Image
            source={{ uri: avatarUrl || `https://i.pravatar.cc/300?u=${user?.id}` }}
            style={styles.avatar}
          />
          <View style={styles.avatarOverlay}>
            <Text style={styles.avatarOverlayText}>Değiştir</Text>
          </View>
        </TouchableOpacity>
        
        <Text style={styles.label}>Görünen İsim</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="İsminizi girin"
          maxLength={100}
        />
        
        <Text style={styles.label}>Biyografi</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={bio}
          onChangeText={setBio}
          placeholder="Kendinden bahset..."
          multiline
          maxLength={500}
          textAlignVertical="top"
        />
        <Text style={styles.charCount}>{bio.length}/500</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: { fontSize: 14, color: '#1A5276', fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#2C3E50' },
  saveButton: { fontSize: 14, color: '#1A5276', fontWeight: '700' },
  content: { padding: 24 },
  avatarContainer: { alignSelf: 'center', marginBottom: 32, position: 'relative' },
  avatar: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#F0F0F0' },
  avatarOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 6,
    borderBottomLeftRadius: 60,
    borderBottomRightRadius: 60,
    alignItems: 'center',
  },
  avatarOverlayText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  label: { fontSize: 14, fontWeight: '600', color: '#2C3E50', marginBottom: 8, marginTop: 16 },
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
  charCount: { fontSize: 11, color: '#95A5A6', textAlign: 'right', marginTop: 4 },
});
