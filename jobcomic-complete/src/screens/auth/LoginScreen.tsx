// src/screens/auth/LoginScreen.tsx
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ComicButton } from '../../components/common/ComicButton';
import { ComicCard } from '../../components/common/ComicCard';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { AuthStackParamList } from '../../types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

export function LoginScreen() {
  const nav = useNavigation<Nav>();
  const { setUser, setLoading, isLoading } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = useCallback(() => {
    const e: typeof errors = {};
    if (!email.includes('@')) e.email = 'Enter a valid email';
    if (password.length < 6) e.password = 'Password must be 6+ characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [email, password]);

  const handleLogin = useCallback(async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await authService.login(email.trim().toLowerCase(), password);
      setUser(user);
    } catch (err: any) {
      Alert.alert('Login Failed', err.message || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [email, password, validate, setUser, setLoading]);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => nav.goBack()}
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.black} />
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>Welcome{'\n'}Back! 👋</Text>
            <Text style={styles.subtitle}>Sign in to your JobComic account</Text>
          </View>

          <ComicCard style={styles.form}>
            {/* Email */}
            <View style={styles.field}>
              <Text style={styles.label}>Email Address</Text>
              <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
                <Ionicons name="mail-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.gray300}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="Email address input"
                />
              </View>
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
            </View>

            {/* Password */}
            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
                <Ionicons name="lock-closed-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.flex]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.gray300}
                  secureTextEntry={!showPassword}
                  accessibilityLabel="Password input"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={COLORS.gray400}
                  />
                </TouchableOpacity>
              </View>
              {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
            </View>

            <TouchableOpacity style={styles.forgotBtn} accessibilityLabel="Forgot password">
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <ComicButton
              label="Sign In"
              onPress={handleLogin}
              isLoading={isLoading}
              variant="primary"
              size="lg"
              fullWidth
            />
          </ComicCard>

          {/* Sign up link */}
          <View style={styles.signupRow}>
            <Text style={styles.signupText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => nav.navigate('Register')} accessibilityLabel="Create account">
              <Text style={styles.signupLink}>Create one!</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    padding: SPACING.lg,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: BORDER.radius.md,
    borderWidth: BORDER.width.regular,
    borderColor: COLORS.black,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    shadowColor: COLORS.black,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  title: {
    fontFamily: FONTS.black,
    fontSize: 36,
    color: COLORS.black,
    lineHeight: 44,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    color: COLORS.gray500,
  },
  form: {
    marginBottom: SPACING.xl,
    gap: SPACING.md,
  },
  field: {
    gap: SPACING.xs,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.black,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BORDER.radius.md,
    borderWidth: BORDER.width.regular,
    borderColor: COLORS.black,
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    minHeight: 52,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  input: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.black,
    flex: 1,
    paddingVertical: SPACING.sm,
  },
  eyeBtn: {
    padding: SPACING.xs,
  },
  errorText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.error,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
  },
  forgotText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.teal,
  },
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signupText: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.gray500,
  },
  signupLink: {
    fontFamily: FONTS.black,
    fontSize: 15,
    color: COLORS.pink,
  },
});
