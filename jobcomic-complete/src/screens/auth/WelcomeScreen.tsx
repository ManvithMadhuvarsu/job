// src/screens/auth/WelcomeScreen.tsx
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ImageBackground,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ComicButton } from '../../components/common/ComicButton';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { AuthStackParamList } from '../../types';

const { width, height } = Dimensions.get('window');

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Welcome'>;

// Comic panel decorations
const DOTS = Array.from({ length: 40 }, (_, i) => i);

export function WelcomeScreen() {
  const nav = useNavigation<Nav>();
  const floatAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    // Float animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -12,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      {/* Comic dot background */}
      <View style={styles.dotPattern}>
        {DOTS.map((i) => (
          <View key={i} style={styles.dot} />
        ))}
      </View>

      {/* Top teal band */}
      <View style={styles.topBand}>
        {/* Zigzag decoration */}
        <View style={styles.zigzag} />

        {/* App logo area */}
        <Animated.View
          style={[
            styles.logoContainer,
            { opacity: fadeAnim, transform: [{ translateY: floatAnim }] },
          ]}
        >
          {/* Comic character placeholder - mascot */}
          <View style={styles.mascot}>
            <View style={styles.mascotHead} />
            <View style={styles.mascotBody} />
            <View style={styles.mascotArm} />

            {/* Speech bubble */}
            <View style={styles.speechBubble}>
              <Text style={styles.speechText}>Find your{'\n'}dream job! 🎯</Text>
              <View style={styles.speechTail} />
            </View>
          </View>

          {/* Badge */}
          <View style={styles.easyBadge}>
            <Text style={styles.easyBadgeText}>EASY!</Text>
          </View>
        </Animated.View>
      </View>

      {/* Content area */}
      <SafeAreaView edges={['bottom']} style={styles.content}>
        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Title */}
          <View style={styles.titleRow}>
            <Text style={styles.titleBlack}>Job</Text>
            <View style={styles.titleHighlight}>
              <Text style={styles.titlePink}>Comic</Text>
            </View>
          </View>

          <Text style={styles.subtitle}>
            AI-powered job hunting across{'\n'}
            <Text style={styles.subtitleBold}>ALL job portals</Text>
            {' '}at once ⚡
          </Text>

          {/* Feature chips */}
          <View style={styles.chips}>
            {[
              '🤖 AI Resume Parser',
              '📊 ATS Score',
              '🌍 Multi-Portal Search',
              '🔔 Hourly Alerts',
            ].map((chip) => (
              <View key={chip} style={styles.chip}>
                <Text style={styles.chipText}>{chip}</Text>
              </View>
            ))}
          </View>

          {/* CTA buttons */}
          <View style={styles.buttons}>
            <ComicButton
              label="Get Started — It's Free!"
              onPress={() => nav.navigate('Register')}
              variant="pink"
              size="lg"
              fullWidth
            />
            <View style={styles.buttonGap} />
            <ComicButton
              label="I Already Have an Account"
              onPress={() => nav.navigate('Login')}
              variant="secondary"
              size="lg"
              fullWidth
            />
          </View>

          <Text style={styles.legal}>
            By continuing, you agree to our Terms & Privacy Policy
          </Text>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  dotPattern: {
    position: 'absolute',
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: SPACING.lg,
    gap: 20,
    opacity: 0.15,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.teal,
  },
  topBand: {
    backgroundColor: COLORS.teal,
    height: height * 0.52,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.black,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zigzag: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 20,
    backgroundColor: COLORS.offWhite,
    borderTopWidth: 3,
    borderTopColor: COLORS.black,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  mascot: {
    width: 120,
    height: 140,
    alignItems: 'center',
    position: 'relative',
  },
  mascotHead: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.pink,
    borderWidth: 3,
    borderColor: COLORS.black,
    marginBottom: 4,
  },
  mascotBody: {
    width: 60,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.yellow,
    borderWidth: 3,
    borderColor: COLORS.black,
  },
  mascotArm: {
    position: 'absolute',
    right: 10,
    top: 80,
    width: 20,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.pink,
    borderWidth: 2,
    borderColor: COLORS.black,
    transform: [{ rotate: '30deg' }],
  },
  speechBubble: {
    position: 'absolute',
    top: -20,
    right: -90,
    backgroundColor: COLORS.white,
    borderRadius: BORDER.radius.lg,
    borderWidth: 2.5,
    borderColor: COLORS.black,
    padding: SPACING.sm,
    width: 120,
    shadowColor: COLORS.black,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  speechText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.black,
    textAlign: 'center',
    lineHeight: 16,
  },
  speechTail: {
    position: 'absolute',
    left: -10,
    bottom: 12,
    width: 12,
    height: 12,
    backgroundColor: COLORS.white,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: COLORS.black,
    transform: [{ rotate: '45deg' }],
  },
  easyBadge: {
    position: 'absolute',
    top: -30,
    left: -30,
    backgroundColor: COLORS.yellow,
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-15deg' }],
    shadowColor: COLORS.black,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  easyBadgeText: {
    fontFamily: FONTS.black,
    fontSize: 13,
    color: COLORS.black,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  titleBlack: {
    fontFamily: FONTS.black,
    fontSize: 42,
    color: COLORS.black,
    lineHeight: 48,
  },
  titleHighlight: {
    backgroundColor: COLORS.pink,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER.radius.sm,
    borderWidth: 2.5,
    borderColor: COLORS.black,
    transform: [{ rotate: '-2deg' }],
  },
  titlePink: {
    fontFamily: FONTS.black,
    fontSize: 42,
    color: COLORS.white,
    lineHeight: 50,
  },
  subtitle: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    color: COLORS.gray600,
    lineHeight: 24,
    marginBottom: SPACING.md,
  },
  subtitleBold: {
    fontFamily: FONTS.black,
    color: COLORS.teal,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  chip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.tealLight,
    borderRadius: BORDER.radius.full,
    borderWidth: 1.5,
    borderColor: COLORS.teal,
  },
  chipText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.tealDark,
  },
  buttons: {
    marginBottom: SPACING.md,
  },
  buttonGap: {
    height: SPACING.sm,
  },
  legal: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.gray400,
    textAlign: 'center',
  },
});
