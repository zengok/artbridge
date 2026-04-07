import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { Colors } from '../../constants/Colors';

export default function PrivacyPolicyScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Gizlilik ve KVKK', headerBackTitle: 'Geri' }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Gizlilik ve Kişisel Verilerin Korunması (KVKK) Metni</Text>
        <Text style={styles.date}>Son Güncelleme: 1 Kasım 2026</Text>

        <Text style={styles.sectionTitle}>1. Veri Sorumlusu ve Temsilcisi</Text>
        <Text style={styles.paragraph}>
          Kişisel verileriniz, veri sorumlusu sıfatıyla ArtBridge tarafından, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca aşağıda açıklanan kapsamda işlenebilecektir.
        </Text>

        <Text style={styles.sectionTitle}>2. Kişisel Verilerin Hangi Amaçla İşleneceği</Text>
        <Text style={styles.paragraph}>
          Toplanan kişisel verileriniz, platform üzerinden size özelleştirilmiş öneriler sunabilmek (örneğin ilgi duyduğunuz sanat dalına göre keşfet sayfasını oluşturmak), arkadaşlarınızı bulabilmeniz ve kullanıcı hesap güvenliğinizi sağlamak amacıyla işlenmektedir. Yüklediğiniz medya dosyaları güvenli bir şekilde saklanır.
        </Text>

        <Text style={styles.sectionTitle}>3. İşlenen Kişisel Verilerin Kimlere ve Hangi Amaçla Aktarılabileceği</Text>
        <Text style={styles.paragraph}>
          Kişisel verileriniz, yasal düzenlemelerin izin verdiği haller dışında, sunucu ve altyapı hizmeti aldığımız yerel hizmet sağlayıcılar (örneğin medya barındırma için Cloudinary) dışında üçüncü şahıslarla paylaşılmamaktadır.
        </Text>

        <Text style={styles.sectionTitle}>4. İlgili Kişinin KVKK m. 11 Kapsamındaki Hakları</Text>
        <Text style={styles.paragraph}>
          Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, eksik/yanlışsa düzeltilmesini isteme, silinmesini/yok edilmesini talep etme gibi haklarınızı kullanmak için iletişim kanallarımızdan bize ulaşabilirsiniz. Hesabınızı sildiğinizde, gönderileriniz ve ilişkili kişisel verileriniz kalıcı olarak imha edilecektir.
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
