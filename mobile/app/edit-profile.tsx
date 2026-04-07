import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';
import { ART_CATEGORIES } from '../constants/categories';
import { useMyProfile, useUpdateProfile } from '../hooks/useUser';
import { uploadMedia } from '../services/post.service';
import { useRouter } from 'expo-router';
import { ArtCategory } from '../types';

export default function EditProfileScreen() {
  const router = useRouter();
  const { data: profile, isLoading } = useMyProfile();
  const updateProfileMutation = useUpdateProfile();
  
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<ArtCategory[]>([]);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setUsername(profile.username || '');
      setBio(profile.bio || '');
      setSelectedCategories(profile.artCategories || []);
    }
  }, [profile]);

  const toggleCategory = (cat: ArtCategory) => {
    setSelectedCategories(prev => {
      if (prev.includes(cat)) {
        return prev.filter(c => c !== cat);
      } else {
        if (prev.length >= 3) {
          Alert.alert('Uyarı', 'En fazla 3 kategori seçebilirsiniz');
          return prev;
        }
        return [...prev, cat];
      }
    });
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    // Basic validation
    if (displayName.length < 2) {
      Alert.alert('Hata', 'Görünen isim en az 2 karakter olmalıdır');
      return;
    }
    const usernameRegex = /^[a-zA-Z0-9_]{3,50}$/;
    if (!usernameRegex.test(username)) {
      Alert.alert('Hata', 'Kullanıcı adı 3-50 karakter olmalı ve sadece harf, rakam, alt çizgi içermelidir');
      return;
    }

    try {
      setIsUploading(true);
      
      let avatarUrl = profile?.avatarUrl;
      
      if (avatarUri) {
        const res = await uploadMedia(avatarUri, 'image');
        avatarUrl = res.url;
        // In a real app we would call updateAvatar API specifically or send it with updateProfile
      }

      await updateProfileMutation.mutateAsync({
        displayName,
        username,
        bio,
        artCategories: selectedCategories,
        avatarUrl // Backend expects this either via updateProfile or separately. We'll pass it if backend supports it.
      });

      if (avatarUri) {
         // Also call update avatar endpoint natively just in case
         // await api.put('/users/me/avatar', { avatarUrl }); // Actually better to have user.service do this
         // Mock: our backend handles it or we can add it to user.service later
      }

      Alert.alert('Başarılı', 'Profiliniz güncellendi');
      router.back();
    } catch (error) {
      Alert.alert('Hata', 'Profil güncellenirken bir hata oluştu');
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  const hasChanges = 
    displayName !== profile?.displayName ||
    username !== profile?.username ||
    bio !== profile?.bio ||
    JSON.stringify(selectedCategories) !== JSON.stringify(profile?.artCategories) ||
    avatarUri !== null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
          <Text style={styles.headerCancelText}>İptal</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profili Düzenle</Text>
        <TouchableOpacity 
          onPress={handleSave} 
          disabled={!hasChanges || updateProfileMutation.isPending || isUploading}
        >
          {updateProfileMutation.isPending || isUploading ? (
            <ActivityIndicator size="small" color={Colors.light.primary} />
          ) : (
            <Text style={[styles.headerSaveText, !hasChanges && styles.headerSaveTextDisabled]}>Kaydet</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Avatar Section */}
        <View style={styles.avatarSection}>
          <Image 
            source={{ uri: avatarUri || profile?.avatarUrl || 'https://via.placeholder.com/150' }} 
            style={styles.avatar} 
          />
          <TouchableOpacity onPress={pickImage}>
            <Text style={styles.changeAvatarText}>Değiştir</Text>
          </TouchableOpacity>
        </View>

        {/* Form fields */}
        <View style={styles.section}>
          <Text style={styles.label}>Görünen İsim</Text>
          <TextInput
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Görünen isminizi girin"
            maxLength={100}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Kullanıcı Adı</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            placeholder="Kullanıcı adı"
            autoCapitalize="none"
            maxLength={50}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Biyografi</Text>
            <Text style={styles.counterText}>{bio.length}/500</Text>
          </View>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={bio}
            onChangeText={setBio}
            placeholder="Kendinizden bahsedin..."
            multiline
            numberOfLines={4}
            maxLength={500}
            textAlignVertical="top"
          />
        </View>

        {/* Categories form */}
        <View style={styles.section}>
          <Text style={styles.label}>Sanat Dalları (En fazla 3)</Text>
          <View style={styles.categoriesContainer}>
            {ART_CATEGORIES.map((cat) => {
              const isSelected = selectedCategories.includes(cat.id as ArtCategory);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    isSelected && styles.categoryChipSelected
                  ]}
                  onPress={() => toggleCategory(cat.id as ArtCategory)}
                >
                  <Text style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextSelected
                  ]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  headerButton: {
    padding: 4,
  },
  headerCancelText: {
    fontSize: 16,
    color: Colors.light.textPrimary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
  },
  headerSaveText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.primary,
  },
  headerSaveTextDisabled: {
    color: Colors.light.textSecondary,
  },
  content: {
    padding: 16,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 12,
    backgroundColor: Colors.light.surface,
  },
  changeAvatarText: {
    color: Colors.light.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.textSecondary,
    marginBottom: 8,
  },
  counterText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border || '#E5E7EB',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: Colors.light.textPrimary,
  },
  textArea: {
    minHeight: 100,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.surface,
  },
  categoryChipSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  categoryChipText: {
    color: Colors.light.textPrimary,
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: '#FFF',
  },
});
