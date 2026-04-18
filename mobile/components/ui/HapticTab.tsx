/**
 * HapticTab.tsx — Tab bileşeni, basıldığında hafif titreşim verir.
 * expo-router Tabs.Screen tabBarButton prop'una uyumlu.
 */
import { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs'
import { Pressable } from 'react-native'
import * as Haptics from 'expo-haptics'

export default function HapticTab(props: BottomTabBarButtonProps) {
  const { children, style, onPress } = props

  const handlePress = (e: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    onPress?.(e)
  }

  return (
    <Pressable
      accessible={props.accessible}
      accessibilityRole={props.accessibilityRole}
      accessibilityState={props.accessibilityState}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      onPress={handlePress}
      style={style}
    >
      {children}
    </Pressable>
  )
}
