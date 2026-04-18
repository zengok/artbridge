import { Tabs } from 'expo-router'
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import HapticTab from '../../components/ui/HapticTab'
import { colors, typography } from '../../src/theme/tokens'
import { SAFE_BOTTOM } from '../../constants/theme'

// ─── Ortadaki özel Create butonu ─────────────────────────────────────────────

function CreateTabButton({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.createBtn}
      activeOpacity={0.85}
    >
      <View style={styles.createInner}>
        <Feather name="plus" size={26} color={colors.cream} />
      </View>
    </TouchableOpacity>
  )
}

// ─── Layout ───────────────────────────────────────────────────────────────────

export default function TabsLayout() {
  const router = useRouter()

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarButton: (props) => <HapticTab {...props} />,
        tabBarBackground: () => (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.cream }]} />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Ana Sayfa',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="home" size={focused ? 22 : 20} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Keşfet',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="search" size={focused ? 22 : 20} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: '',
          tabBarButton: () => (
            <CreateTabButton onPress={() => router.push('/(tabs)/create')} />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Bildirimler',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="bell" size={focused ? 22 : 20} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="user" size={focused ? 22 : 20} color={color} />
          ),
        }}
      />
      <Tabs.Screen name="two" options={{ href: null }} />
    </Tabs>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    height: 64 + SAFE_BOTTOM,
    paddingBottom: SAFE_BOTTOM + 10,
    backgroundColor: 'transparent',
    elevation: 0,
  },
  tabLabel: {
    fontFamily: typography.sans,
    fontSize: 10,
  },
  createBtn: {
    top: -20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
})
