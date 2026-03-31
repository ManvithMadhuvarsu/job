// src/components/common/ComicButton.tsx
import React, { memo, useCallback } from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { COLORS, BORDER, SHADOWS, FONTS, SPACING } from '../../constants/theme';

type Variant = 'primary' | 'secondary' | 'pink' | 'yellow' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ComicButtonProps {
  label: string;
  onPress: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  size?: Size;
  icon?: React.ReactNode;
  style?: ViewStyle;
  labelStyle?: TextStyle;
  fullWidth?: boolean;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export const ComicButton = memo(function ComicButton({
  label,
  onPress,
  isLoading = false,
  disabled = false,
  variant = 'primary',
  size = 'md',
  icon,
  style,
  labelStyle,
  fullWidth = false,
}: ComicButtonProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: pressed.value * 3 },
      { translateY: pressed.value * 3 },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    shadowOffset: {
      width: 4 - pressed.value * 4,
      height: 4 - pressed.value * 4,
    },
  }));

  const handlePressIn = useCallback(() => {
    pressed.value = withSpring(1, { damping: 15 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [pressed]);

  const handlePressOut = useCallback(() => {
    pressed.value = withSpring(0, { damping: 15 });
  }, [pressed]);

  const handlePress = useCallback(() => {
    if (!disabled && !isLoading) {
      onPress();
    }
  }, [disabled, isLoading, onPress]);

  const variantStyle = variantStyles[variant];
  const sizeStyle = sizeStyles[size];

  return (
    <View style={[styles.wrapper, fullWidth && styles.fullWidth, style]}>
      {/* Shadow layer */}
      <View style={[styles.shadow, variantStyle.shadow, sizeStyle.button]} />

      {/* Button */}
      <AnimatedTouchable
        style={[
          styles.button,
          variantStyle.button,
          sizeStyle.button,
          disabled && styles.disabled,
          animatedStyle,
          shadowStyle,
        ]}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || isLoading}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || isLoading, busy: isLoading }}
        activeOpacity={1}
      >
        {isLoading ? (
          <ActivityIndicator color={variantStyle.textColor} size="small" />
        ) : (
          <View style={styles.content}>
            {icon && <View style={styles.icon}>{icon}</View>}
            <Text style={[styles.label, variantStyle.label, sizeStyle.label, labelStyle]}>
              {label}
            </Text>
          </View>
        )}
      </AnimatedTouchable>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  shadow: {
    position: 'absolute',
    borderRadius: BORDER.radius.md,
    borderWidth: BORDER.width.regular,
    borderColor: COLORS.black,
    bottom: -4,
    right: -4,
    left: 0,
    top: 0,
  },
  button: {
    borderRadius: BORDER.radius.md,
    borderWidth: BORDER.width.regular,
    borderColor: COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  icon: {
    marginRight: 2,
  },
  label: {
    fontFamily: FONTS.black,
    letterSpacing: 0.5,
  },
});

const variantStyles: Record<
  Variant,
  { button: ViewStyle; label: TextStyle; shadow: ViewStyle; textColor: string }
> = {
  primary: {
    button: { backgroundColor: COLORS.teal },
    label: { color: COLORS.white },
    shadow: { backgroundColor: COLORS.tealDark },
    textColor: COLORS.white,
  },
  secondary: {
    button: { backgroundColor: COLORS.white },
    label: { color: COLORS.black },
    shadow: { backgroundColor: COLORS.gray300 },
    textColor: COLORS.black,
  },
  pink: {
    button: { backgroundColor: COLORS.pink },
    label: { color: COLORS.white },
    shadow: { backgroundColor: '#C0005E' },
    textColor: COLORS.white,
  },
  yellow: {
    button: { backgroundColor: COLORS.yellow },
    label: { color: COLORS.black },
    shadow: { backgroundColor: COLORS.yellowDark },
    textColor: COLORS.black,
  },
  ghost: {
    button: { backgroundColor: 'transparent' },
    label: { color: COLORS.teal },
    shadow: { backgroundColor: 'transparent', borderColor: 'transparent' },
    textColor: COLORS.teal,
  },
  danger: {
    button: { backgroundColor: COLORS.error },
    label: { color: COLORS.white },
    shadow: { backgroundColor: '#B91C1C' },
    textColor: COLORS.white,
  },
};

const sizeStyles: Record<Size, { button: ViewStyle; label: TextStyle }> = {
  sm: {
    button: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm - 2, minHeight: 36 },
    label: { fontSize: 13 },
  },
  md: {
    button: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm + 2, minHeight: 48 },
    label: { fontSize: 15 },
  },
  lg: {
    button: { paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, minHeight: 56 },
    label: { fontSize: 17 },
  },
};
