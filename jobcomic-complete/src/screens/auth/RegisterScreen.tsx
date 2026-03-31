// src/screens/auth/RegisterScreen.tsx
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
import { notificationService } from '../../services/notificationService';
import { useAuthStore } from '../../store/authStore';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { AuthStackParamList } from '../../types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

export function RegisterScreen() {
  const nav = useNavigation<Nav>();
  const { setUser, setLoading, isLoading } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = useCallback(() => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Enter your full name';
    if (!email.includes('@')) e.email = 'Enter a valid email';
    if (password.length < 8) e.password = 'Password must be 8+ characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [name, email, password]);

  const handleRegister = useCallback(async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await authService.register(
        email.trim().toLowerCase(),
        password,
        name.trim()
      );
      // Request notification permissions
      await notificationService.requestPermissions();
      await notificationService.registerBackgroundFetch();
      setUser(user);
    } catch (err: any) {
      Alert.alert('Registration Failed', err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [name, email, password, validate, setUser, setLoading]);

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
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => nav.goBack()}
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.black} />
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>Create{'\n'}Account 🚀</Text>
            <Text style={styles.subtitle}>Start your AI-powered job hunt today</Text>
          </View>

          {/* Features quick list */}
          <View style={styles.features}>
            {[
              { icon: '🤖', text: 'AI Resume Analysis' },
              { icon: '🌍', text: 'Search 50+ job portals' },
              { icon: '🔔', text: 'Hourly job alerts' },
            ].map((f) => (
              <View key={f.text} style={styles.featureRow}>
                <Text style={styles.featureIcon}>{f.icon}</Text>
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            ))}
          </View>

          <ComicCard style={styles.form}>
            {/* Name */}
            <View style={styles.field}>
              <Text style={styles.label}>Full Name</Text>
              <View style={[styles.inputWrapper, errors.name && styles.inputError]}>
                <Ionicons name="person-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Alex Johnson"
                  placeholderTextColor={COLORS.gray300}
                  autoCapitalize="words"
                  accessibilityLabel="Full name input"
                />
              </View>
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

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
                  placeholder="8+ characters"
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

            <ComicButton
              label="Create My Account"
              onPress={handleRegister}
              isLoading={isLoading}
              variant="pink"
              size="lg"
              fullWidth
            />

            <Text style={styles.terms}>
              By creating an account you agree to our{' '}
              <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
              <Text style={styles.termsLink}>Privacy Policy</Text>
            </Text>
          </ComicCard>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => nav.navigate('Login')} accessibilityLabel="Sign in">
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.offWhite },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: SPACING.lg },
  backBtn: {
    width: 44, height: 44,
    borderRadius: BORDER.radius.md,
    borderWidth: BORDER.width.regular,
    borderColor: COLORS.black,
    backgroundColor: COLORS.white,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.lg,
    shadowColor: COLORS.black,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1, shadowRadius: 0, elevation: 4,
  },
  header: { marginBottom: SPACING.lg },
  title: { fontFamily: FONTS.black, fontSize: 36, color: COLORS.black, lineHeight: 44, marginBottom: SPACING.sm },
  subtitle: { fontFamily: FONTS.medium, fontSize: 16, color: COLORS.gray500 },
  features: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.lg, gap: SPACING.sm },
  featureRow: {
    flex: 1, alignItems: 'center',
    backgroundColor: COLORS.tealLight,
    borderRadius: BORDER.radius.md,
    borderWidth: BORDER.width.thin,
    borderColor: COLORS.teal,
    padding: SPACING.sm,
    gap: SPACING.xs,
  },
  featureIcon: { fontSize: 22 },
  featureText: { fontFamily: FONTS.bold, fontSize: 11, color: COLORS.tealDark, textAlign: 'center' },
  form: { marginBottom: SPACING.xl, gap: SPACING.md },
  field: { gap: SPACING.xs },
  label: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.black },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: BORDER.radius.md, borderWidth: BORDER.width.regular,
    borderColor: COLORS.black, backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md, minHeight: 52,
  },
  inputError: { borderColor: COLORS.error },
  inputIcon: { marginRight: SPACING.sm },
  input: { fontFamily: FONTS.medium, fontSize: 15, color: COLORS.black, flex: 1, paddingVertical: SPACING.sm },
  eyeBtn: { padding: SPACING.xs },
  errorText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.error },
  terms: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.gray400, textAlign: 'center', lineHeight: 18 },
  termsLink: { fontFamily: FONTS.bold, color: COLORS.teal },
  loginRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  loginText: { fontFamily: FONTS.medium, fontSize: 15, color: COLORS.gray500 },
  loginLink: { fontFamily: FONTS.black, fontSize: 15, color: COLORS.pink },
});
