import React from 'react'
import { Text, TextProps, StyleSheet } from 'react-native'
import { colors, typography } from '../../src/theme/tokens'

interface TypoProps extends TextProps {
  children: React.ReactNode
}

export const DisplayTitle: React.FC<TypoProps> = ({ children, style, ...props }) => (
  <Text style={[styles.displayTitle, style]} {...props}>{children}</Text>
)

export const SectionTitle: React.FC<TypoProps> = ({ children, style, ...props }) => (
  <Text style={[styles.sectionTitle, style]} {...props}>{children}</Text>
)

export const CardTitle: React.FC<TypoProps> = ({ children, style, ...props }) => (
  <Text style={[styles.cardTitle, style]} {...props}>{children}</Text>
)

export const BodyText: React.FC<TypoProps> = ({ children, style, ...props }) => (
  <Text style={[styles.bodyText, style]} {...props}>{children}</Text>
)

export const Caption: React.FC<TypoProps> = ({ children, style, ...props }) => (
  <Text style={[styles.caption, style]} {...props}>{children}</Text>
)

export const Label: React.FC<TypoProps> = ({ children, style, ...props }) => (
  <Text style={[styles.label, style]} {...props}>{children}</Text>
)

const styles = StyleSheet.create({
  displayTitle: {
    fontFamily: typography.serif,
    fontSize: 28,
    color: colors.ink,
  },
  sectionTitle: {
    fontFamily: typography.serif,
    fontSize: 20,
    color: colors.ink,
  },
  cardTitle: {
    fontFamily: typography.serif,
    fontSize: 16,
    color: colors.ink,
  },
  bodyText: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.ink,
    lineHeight: 22,
  },
  caption: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.muted,
  },
  label: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.muted,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
})
