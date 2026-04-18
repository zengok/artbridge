import React from 'react'
import { TouchableOpacity, Text, StyleSheet } from 'react-native'
import { colors, radius, typography } from '../../src/theme/tokens'

interface CategoryPillProps {
  label: string
  active: boolean
  onPress: () => void
}

const CategoryPill: React.FC<CategoryPillProps> = ({ label, active, onPress }) => {
  return (
    <TouchableOpacity
      style={[styles.pill, active ? styles.pillActive : styles.pillInactive]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={[styles.text, active ? styles.textActive : styles.textInactive]}>
        {label}
      </Text>
    </TouchableOpacity>
  )
}

export default CategoryPill

const styles = StyleSheet.create({
  pill: {
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  pillActive: {
    backgroundColor: colors.ink,
  },
  pillInactive: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  text: {
    fontFamily: typography.sans,
    fontSize: 12,
  },
  textActive: {
    color: colors.cream,
  },
  textInactive: {
    color: colors.muted,
  },
})
