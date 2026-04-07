import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { Colors } from '../../constants/Colors';
import api from '../../services/api';

interface NotificationPreferences {
  likes: boolean;
  comments: boolean;
  follows: boolean;
  shares: boolean;
  rankings: boolean;
  system: boolean;
}

export default function NotificationSettings() {
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    likes: true,
    comments: true,
    follows: true,
    shares: true,
    rankings: true,
    system: true,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const { data } = await api.get('/users/me/notification-preferences');
      if (data.success && data.data) {
        setPreferences(data.data as NotificationPreferences);
      }
    } catch (error) {
      console.log('Error fetching notification preferences', error);
    } finally {
      setIsLoading(false);
    }
  };

  const togglePreference = async (key: keyof NotificationPreferences) => {
    // Optimistic update
    const newPrefs = { ...preferences, [key]: !preferences[key] };
    setPreferences(newPrefs);

    try {
      await api.put('/users/me/notification-preferences', newPrefs);
    } catch (error) {
      // Revert on error
      setPreferences(preferences);
      alert('Ayarlar güncellenirken bir hata oluştu');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  const items = [
    { key: 'likes', title: 'Beğeniler', description: 'Gönderileriniz beğenildiğinde' },
    { key: 'comments', title: 'Yorumlar', description: 'Gönderilerinize yorum yapıldığında' },
    { key: 'follows', title: 'Yeni Takipçiler', description: 'Sizi takip etmeye başlayanlar' },
    { key: 'shares', title: 'Paylaşımlar', description: 'Gönderileriniz paylaşıldığında' },
    { key: 'rankings', title: 'Sıralamalar', description: 'Aylık sıralamalara girdiğinizde' },
    { key: 'system', title: 'Sistem Bildirimleri', description: 'Önemli güncellemeler ve duyurular' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Bildirim Ayarları', headerBackTitle: 'Geri' }} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {items.map((item) => (
          <View key={item.key} style={styles.settingItem}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>{item.title}</Text>
              <Text style={styles.settingDescription}>{item.description}</Text>
            </View>
            <Switch
              value={preferences[item.key as keyof NotificationPreferences]}
              onValueChange={() => togglePreference(item.key as keyof NotificationPreferences)}
              trackColor={{ false: '#767577', true: Colors.light.primary }}
              thumbColor={'#f4f3f4'}
            />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 16,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
  },
  settingTextContainer: {
    flex: 1,
    paddingRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.textPrimary,
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
});
