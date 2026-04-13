import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { userService } from '../services/user.service';
import { Colors } from '../constants/Colors';

interface SearchUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  isVerified: boolean;
  bio?: string;
  followerCount: number;
  postCount: number;
  isFollowing: boolean;
}

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const performSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      const result = await userService.searchUsers(q.trim());
      setResults(result.data);
    } catch (error) {
      console.error('[SEARCH] Error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChangeText = (text: string) => {
    setQuery(text);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => performSearch(text), 400);
  };

  const handleSubmit = () => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    performSearch(query);
    Keyboard.dismiss();
  };

  const renderUser = ({ item }: { item: SearchUser }) => (
    <TouchableOpacity
      style={styles.userItem}
      onPress={() => {
        Keyboard.dismiss();
        router.push(`/user/${item.id}`);
      }}
      activeOpacity={0.7}
    >
      <Image
        source={{ uri: item.avatarUrl || `https://i.pravatar.cc/150?u=${item.id}` }}
        style={styles.avatar}
      />
      <View style={styles.userInfo}>
        <View style={styles.nameRow}>
          <Text style={styles.displayName} numberOfLines={1}>
            {item.displayName}
          </Text>
          {item.isVerified && <Text style={styles.verifiedBadge}>✓</Text>}
        </View>
        <Text style={styles.username}>@{item.username}</Text>
        {item.bio ? (
          <Text style={styles.bio} numberOfLines={1}>
            {item.bio}
          </Text>
        ) : null}
        <View style={styles.statsRow}>
          <Text style={styles.stat}>{item.followerCount} takipçi</Text>
          <Text style={styles.statDivider}>·</Text>
          <Text style={styles.stat}>{item.postCount} gönderi</Text>
        </View>
      </View>
      {item.isFollowing && (
        <View style={styles.followingBadge}>
          <Text style={styles.followingBadgeText}>Takip</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderEmpty = () => {
    if (loading) return null;
    if (!searched) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyTitle}>Sanatçı Ara</Text>
          <Text style={styles.emptySubtitle}>
            İsim veya kullanıcı adına göre ara
          </Text>
        </View>
      );
    }
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>😕</Text>
        <Text style={styles.emptyTitle}>Sonuç bulunamadı</Text>
        <Text style={styles.emptySubtitle}>
          "{query}" için kullanıcı bulunamadı
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.textPrimary} />
        </TouchableOpacity>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#95A5A6" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Kullanıcı ara..."
            placeholderTextColor="#95A5A6"
            value={query}
            onChangeText={handleChangeText}
            onSubmitEditing={handleSubmit}
            returnKeyType="search"
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setResults([]);
                setSearched(false);
              }}
            >
              <Ionicons name="close-circle" size={18} color="#95A5A6" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Loading */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={Colors.light.primary} />
        </View>
      )}

      {/* Results */}
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={renderUser}
        ListEmptyComponent={renderEmpty}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={results.length === 0 ? styles.emptyList : undefined}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 10,
  },
  backButton: { padding: 4 },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchIcon: { marginRight: 2 },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#2C3E50',
    height: '100%',
  },
  loadingContainer: { paddingVertical: 12, alignItems: 'center' },

  // User item
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F0F0F0',
  },
  userInfo: { flex: 1, marginLeft: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  displayName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2C3E50',
    flex: 1,
  },
  verifiedBadge: {
    fontSize: 13,
    color: Colors.light.primary,
    fontWeight: '700',
  },
  username: { fontSize: 13, color: '#7F8C8D', marginTop: 2 },
  bio: { fontSize: 13, color: '#5D6D7E', marginTop: 3, lineHeight: 18 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 },
  stat: { fontSize: 12, color: '#95A5A6' },
  statDivider: { fontSize: 12, color: '#BDC3C7' },
  followingBadge: {
    backgroundColor: '#EBF5FB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#AED6F1',
  },
  followingBadgeText: { fontSize: 12, color: Colors.light.primary, fontWeight: '600' },
  separator: { height: 1, backgroundColor: '#F3F4F6', marginLeft: 80 },

  // Empty
  emptyList: { flex: 1 },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyIcon: { fontSize: 52, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#2C3E50', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#7F8C8D', textAlign: 'center', lineHeight: 20 },
});
