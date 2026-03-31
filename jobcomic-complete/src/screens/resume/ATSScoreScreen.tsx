// src/screens/resume/ATSScoreScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ATSRing } from '../../components/common/ATSRing';
import { ComicCard } from '../../components/common/ComicCard';
import { ComicButton } from '../../components/common/ComicButton';
import { resumeService } from '../../services/resumeService';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { Resume, ATSImprovement } from '../../types';

const PRIORITY_COLORS = {
  high: { bg: COLORS.errorLight, text: COLORS.error, icon: '🔴' },
  medium: { bg: COLORS.warningLight, text: COLORS.warning, icon: '🟡' },
  low: { bg: COLORS.successLight, text: COLORS.success, icon: '🟢' },
};

function ScoreBar({
  label,
  score,
  color,
}: {
  label: string;
  score: number;
  color: string;
}) {
  return (
    <View style={barStyles.row}>
      <Text style={barStyles.label}>{label}</Text>
      <View style={barStyles.barBg}>
        <View style={[barStyles.barFill, { width: `${score}%` as any, backgroundColor: color }]} />
      </View>
      <Text style={[barStyles.value, { color }]}>{score}</Text>
    </View>
  );
}

const barStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  label: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.black, width: 90 },
  barBg: {
    flex: 1, height: 12, backgroundColor: COLORS.gray100,
    borderRadius: 6, borderWidth: 1.5, borderColor: COLORS.black, overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: 6 },
  value: { fontFamily: FONTS.black, fontSize: 14, width: 32, textAlign: 'right' },
});

export function ATSScoreScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<RouteProp<{ ATSScore: { resumeId: string } }, 'ATSScore'>>();
  const { resumeId } = route.params;
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    resumeService.getResume(resumeId)
      .then(setResume)
      .finally(() => setLoading(false));
  }, [resumeId]);

  const ats = resume?.atsScore;
  const parsed = resume?.parsedData;

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={COLORS.teal} />
          <Text style={styles.loaderText}>Loading ATS Score...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!resume || !ats) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loader}>
          <Text style={styles.errorEmoji}>⏳</Text>
          <Text style={styles.loaderText}>Resume is still being analyzed...</Text>
          <Text style={styles.loaderSub}>Check back in a moment</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => nav.goBack()}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.black} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ATS Analysis</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Score Hero */}
        <LinearGradient
          colors={
            ats.overall >= 80
              ? [COLORS.success, '#16A34A']
              : ats.overall >= 60
              ? ['#F59E0B', '#D97706']
              : [COLORS.error, '#B91C1C']
          }
          style={styles.hero}
        >
          <View style={styles.heroDots}>
            {Array.from({ length: 20 }).map((_, i) => (
              <View key={i} style={styles.heroDot} />
            ))}
          </View>

          <ATSRing score={ats.overall} size={180} strokeWidth={16} />

          <Text style={styles.heroTitle}>
            {ats.overall >= 80 ? '🏆 Outstanding!' :
             ats.overall >= 60 ? '👍 Looking Good!' : '⚠️ Needs Improvement'}
          </Text>
          <Text style={styles.heroSub}>
            {resume.fileName}
          </Text>
        </LinearGradient>

        {/* Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Score Breakdown</Text>
          <ComicCard>
            {Object.entries(ats.breakdown).map(([key, value]) => {
              const color = value >= 80 ? COLORS.success : value >= 60 ? COLORS.warning : COLORS.error;
              const labels: Record<string, string> = {
                keywords: 'Keywords',
                formatting: 'Formatting',
                skills: 'Skills',
                experience: 'Experience',
                education: 'Education',
              };
              return (
                <ScoreBar
                  key={key}
                  label={labels[key] ?? key}
                  score={value}
                  color={color}
                />
              );
            })}
          </ComicCard>
        </View>

        {/* Strengths */}
        {ats.strengths.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>✅ Strengths</Text>
            <ComicCard backgroundColor={COLORS.successLight} borderColor={COLORS.success}>
              {ats.strengths.map((s, i) => (
                <View key={i} style={styles.strengthRow}>
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                  <Text style={styles.strengthText}>{s}</Text>
                </View>
              ))}
            </ComicCard>
          </View>
        )}

        {/* Missing Keywords */}
        {ats.missingKeywords.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🔍 Missing Keywords</Text>
            <ComicCard backgroundColor={COLORS.pinkLight} borderColor={COLORS.pink}>
              <Text style={styles.missingDesc}>
                Adding these keywords could significantly improve your match rate:
              </Text>
              <View style={styles.keywordsRow}>
                {ats.missingKeywords.map((kw) => (
                  <View key={kw} style={styles.keywordChip}>
                    <Text style={styles.keywordText}>{kw}</Text>
                  </View>
                ))}
              </View>
            </ComicCard>
          </View>
        )}

        {/* Improvements */}
        {ats.improvements.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>💡 Improvement Suggestions</Text>
            <View style={styles.improvementsGap}>
              {ats.improvements.map((imp, i) => {
                const p = PRIORITY_COLORS[imp.priority];
                return (
                  <ComicCard key={i} backgroundColor={p.bg} borderColor={COLORS.black} shadowOffset={2}>
                    <View style={styles.impHeader}>
                      <Text style={styles.impPriorityIcon}>{p.icon}</Text>
                      <View style={[styles.impPriority, { backgroundColor: p.text }]}>
                        <Text style={styles.impPriorityText}>
                          {imp.priority.toUpperCase()} PRIORITY
                        </Text>
                      </View>
                      <Text style={styles.impCategory}>{imp.category}</Text>
                    </View>
                    <Text style={styles.impSuggestion}>{imp.suggestion}</Text>
                    <View style={styles.impImpact}>
                      <Ionicons name="trending-up-outline" size={14} color={COLORS.teal} />
                      <Text style={styles.impImpactText}>{imp.impact}</Text>
                    </View>
                  </ComicCard>
                );
              })}
            </View>
          </View>
        )}

        {/* Skills detected */}
        {parsed?.skills && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🛠️ Detected Skills</Text>
            <ComicCard>
              <View style={styles.skillsRow}>
                {parsed.skills.map((skill) => (
                  <View key={skill} style={styles.skillChip}>
                    <Text style={styles.skillText}>{skill}</Text>
                  </View>
                ))}
              </View>
            </ComicCard>
          </View>
        )}

        {/* CTA */}
        <View style={styles.section}>
          <ComicButton
            label="🔍 Find Matching Jobs"
            onPress={() => nav.navigate('Search', {
              screen: 'SearchMain',
              params: { initialKeywords: parsed?.keywords },
            })}
            variant="primary"
            size="lg"
            fullWidth
          />
        </View>

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.offWhite },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  errorEmoji: { fontSize: 56 },
  loaderText: { fontFamily: FONTS.bold, fontSize: 16, color: COLORS.black },
  loaderSub: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.gray500 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white, borderBottomWidth: 2, borderBottomColor: COLORS.black,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: BORDER.radius.md,
    borderWidth: 2, borderColor: COLORS.black, backgroundColor: COLORS.white,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.black, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3,
  },
  headerTitle: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.black },
  hero: {
    paddingVertical: SPACING.xxl, alignItems: 'center', gap: SPACING.md,
    position: 'relative', overflow: 'hidden',
  },
  heroDots: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row', flexWrap: 'wrap', padding: SPACING.md, gap: 16, opacity: 0.2,
  },
  heroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.white },
  heroTitle: { fontFamily: FONTS.black, fontSize: 24, color: COLORS.white },
  heroSub: { fontFamily: FONTS.medium, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  section: { paddingHorizontal: SPACING.md, marginTop: SPACING.lg },
  sectionTitle: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.black, marginBottom: SPACING.sm },
  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.xs },
  strengthText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.black, flex: 1 },
  missingDesc: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.gray600, marginBottom: SPACING.sm },
  keywordsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  keywordChip: {
    paddingHorizontal: SPACING.sm, paddingVertical: 4,
    backgroundColor: COLORS.white, borderRadius: BORDER.radius.full,
    borderWidth: 1.5, borderColor: COLORS.pink,
  },
  keywordText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.pink },
  improvementsGap: { gap: SPACING.sm },
  impHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  impPriorityIcon: { fontSize: 16 },
  impPriority: {
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: BORDER.radius.sm,
  },
  impPriorityText: { fontFamily: FONTS.black, fontSize: 10, color: COLORS.white },
  impCategory: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.black },
  impSuggestion: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.black, lineHeight: 20, marginBottom: SPACING.sm },
  impImpact: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  impImpactText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.teal },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  skillChip: {
    paddingHorizontal: SPACING.sm, paddingVertical: 4,
    backgroundColor: COLORS.tealLight, borderRadius: BORDER.radius.full,
    borderWidth: 1.5, borderColor: COLORS.teal,
  },
  skillText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.tealDark },
});
