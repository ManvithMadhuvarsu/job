// src/components/ErrorBoundary.tsx
import React, { Component, ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, FONTS, SPACING, BORDER } from '../constants/theme';

interface Props { children: ReactNode; }
interface State { hasError: boolean; error?: Error; }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('App crashed:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.emoji}>🤕</Text>
          <Text style={styles.title}>Oops! Something broke.</Text>
          <Text style={styles.message}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => this.setState({ hasError: false, error: undefined })}
            accessibilityLabel="Try again"
          >
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: SPACING.xl, backgroundColor: COLORS.offWhite,
  },
  emoji: { fontSize: 64, marginBottom: SPACING.lg },
  title: { fontFamily: FONTS.black, fontSize: 22, color: COLORS.black, marginBottom: SPACING.sm },
  message: {
    fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray500,
    textAlign: 'center', lineHeight: 22, marginBottom: SPACING.xl,
  },
  retryBtn: {
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    backgroundColor: COLORS.teal,
    borderRadius: BORDER.radius.md, borderWidth: BORDER.width.regular, borderColor: COLORS.black,
    shadowColor: COLORS.black, shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1, shadowRadius: 0, elevation: 5,
  },
  retryText: { fontFamily: FONTS.black, fontSize: 16, color: COLORS.white },
});
