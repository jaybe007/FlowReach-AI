import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface BadgeProps {
  label?: string;
  text?: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  color?: string;
}

export const Badge: React.FC<BadgeProps> = ({ label, text, variant = 'primary', color }) => {
  const displayLabel = text || label || '';

  let finalVariant = variant;
  if (color) {
    switch (color.toLowerCase()) {
      case 'green':
        finalVariant = 'success';
        break;
      case 'yellow':
        finalVariant = 'warning';
        break;
      case 'red':
        finalVariant = 'danger';
        break;
      case 'blue':
        finalVariant = 'primary';
        break;
      case 'gray':
      default:
        finalVariant = 'neutral';
        break;
    }
  }

  return (
    <View style={[styles.badge, styles[finalVariant]]}>
      <Text style={[styles.text, textStyles[finalVariant]]}>{displayLabel}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  primary: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  success: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  warning: {
    backgroundColor: 'rgba(234, 179, 8, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.3)',
  },
  danger: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  neutral: {
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
});

const textStyles = StyleSheet.create({
  primary: { color: '#818cf8' },
  success: { color: '#4ade80' },
  warning: { color: '#facc15' },
  danger: { color: '#f87171' },
  neutral: { color: '#94a3b8' },
});
