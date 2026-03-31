// src/components/common/ComicCard.tsx
import React, { memo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, BORDER, SHADOWS } from '../../constants/theme';

interface ComicCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  shadowColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  padding?: number;
  shadowOffset?: number;
}

export const ComicCard = memo(function ComicCard({
  children,
  style,
  shadowColor = COLORS.black,
  backgroundColor = COLORS.white,
  borderColor = COLORS.black,
  padding = 16,
  shadowOffset = 4,
}: ComicCardProps) {
  return (
    <View style={[styles.wrapper, style]}>
      {/* Shadow */}
      <View
        style={[
          styles.shadow,
          {
            backgroundColor: shadowColor,
            borderRadius: BORDER.radius.lg,
            bottom: -shadowOffset,
            right: -shadowOffset,
          },
        ]}
      />
      {/* Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor,
            borderColor,
            padding,
            borderRadius: BORDER.radius.lg,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  shadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: BORDER.width.regular,
    borderColor: 'transparent',
  },
  card: {
    borderWidth: BORDER.width.regular,
    position: 'relative',
    zIndex: 1,
  },
});
