import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { Colors } from '../../constants/Colors';

export default function TermsOfServiceScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Kullanım Şartları', headerBackTitle: 'Geri' }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Kullanım Şartları ve Topluluk Kuralları</Text>
        <Text style={styles.date}>Son Güncelleme: 1 Kasım 2026</Text>

        <Text style={styles.sectionTitle}>1. Hesabınızın Kullanımı</Text>
        <Text style={styles.paragraph}>
          ArtBridge platformunda hesap açarken gerçek, doğru ve güncel bilgiler sunmalısınız. Hesabınızın güvenliğinden ve yapılan işlemlerden tamamen siz sorumlusunuz.
        </Text>

        <Text style={styles.sectionTitle}>2. Topluluk Kuralları</Text>
        <Text style={styles.paragraph}>
          Kullanıcılar; yasa dışı, tehditkar, hakaret içeren, telif hakkı ihlali barındıran veya diğer kullanıcıları rahatsız edici sanatsal içerikler paylaşamazlar. Topluluk Kurallarını ihlal eden gönderiler rapor edilebilir ve belirli ihlal sayılarına ulaştığında otomatik olarak gizlenir veya moderatör tarafından silinebilir. Şüpheli durumlarda hesabınız uyarı mesajı gönderilmeden askıya alınabilir.
        </Text>

        <Text style={styles.sectionTitle}>3. İçerik ve Telif Hakkı</Text>
        <Text style={styles.paragraph}>
          ArtBridge, kullanıcıların fikri mülkiyet haklarına saygı duyar. Başkasına ait eserleri kendi eserinizmiş gibi yükleyemezsiniz. Paylaştığınız içeriklerin (video, fotoğraf vs.) üçüncü şahısların haklarını ihlal etmediğinden emin olmalısınız. Telif ihlali barındıran içerikler derhal kaldırılacaktır.
        </Text>

        <Text style={styles.sectionTitle}>4. Sıralama Sistemi</Text>
        <Text style={styles.paragraph}>
          Aylık popülerlik sıralaması sistem bazında etkileşim puanlarına (beğeni, yorum, paylaşım) göre belirlenir. Sahte beğeni ve yorum satın alınması veya hileli manipülasyon girişiminde bulunulması, hesabın sıralama listelerinden kalıcı olarak çıkartılmasına yol açar.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
    marginBottom: 8,
  },
  date: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 14,
    color: Colors.light.textPrimary,
    lineHeight: 22,
    marginBottom: 16,
  },
});
