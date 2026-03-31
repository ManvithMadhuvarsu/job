// src/screens/home/DashboardScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ComicCard } from '../../components/common/ComicCard';
import { ComicButton } from '../../components/common/ComicButton';
import { JobCard } from '../../components/cards/JobCard';
import { ATSRing } from '../../components/common/ATSRing';
import { useAuthStore } from '../../store/authStore';
import { useJobStore } from '../../store/jobStore';
import { jobSearchService } from '../../services/jobSearchService';
import { resumeService } from '../../services/resumeService';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { Job, Resume } from '../../types';

const SOURCE_BADGES = [
  { label: 'LinkedIn', color: '#0077B5', bg: '#E8F4FD' },
  { label: 'Indeed', color: '#003A9B', bg: '#EEF1FF' },
  { label: 'Google Jobs', color: '#EA4335', bg: '#FEE8E6' },
  { label: 'RemoteOK', color: '#00B4A2', bg: '#E0F7F5' },
  { label: 'USAJobs', color: '#003F7F', bg: '#E6EDF8' },
  { label: 'Naukri', color: '#FF7555', bg: '#FFF0EC' },
  { label: 'Monster', color: '#6B21A8', bg: '#F3E8FF' },
  { label: 'Glassdoor', color: '#0CAA41', bg: '#E6F8ED' },
];

export function DashboardScreen() {
  const nav = useNavigation<any>();
  const { user } = useAuthStore();
  const { searchResults, setSearchResults, toggleSaveJob, savedJobs } = useJobStore();
  const [latestResume, setLatestResume] = useState<Resume | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      // Load latest resume
      const resumes = await resumeService.getUserResumes(user.id);
      if (resumes.length > 0) setLatestResume(resumes[0]);

      // Load matched jobs
      const results = await jobSearchService.search({
        keywords: resumes[0]?.parsedData?.keywords ?? ['software engineer'],
        datePosted: '24h',
        workType: ['remote', 'hybrid', 'onsite'],
      });
      setSearchResults(results);
    } catch { /* silent fail */ }
  }, [user, setSearchResults]);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleJobPress = useCallback((job: Job) => {
    nav.navigate('JobDetail', { job });
  }, [nav]);

  const handleJobSave = useCallback((job: Job) => {
    toggleSaveJob(job);
  }, [toggleSaveJob]);

  const isSaved = useCallback((jobId: string) =>
    savedJobs.some((j) => j.id === jobId), [savedJobs]);

  const atsScore = latestResume?.atsScore?.overall;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.teal} />}
      >
        {/* ── Header ── */}
        <LinearGradient
          colors={[COLORS.teal, COLORS.tealDark]}
          style={styles.header}
        >
          {/* Dot texture */}
          <View style={styles.headerDots}>
            {Array.from({ length: 24 }).map((_, i) => (
              <View key={i} style={styles.headerDot} />
            ))}
          </View>

          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>{greeting},</Text>
              <Text style={styles.userName}>
                {user?.displayName?.split(' ')[0] ?? 'Job Seeker'} 👋
              </Text>
            </View>
            <TouchableOpacity
              style={styles.notifBtn}
              onPress={() => nav.navigate('Notifications')}
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={22} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            {[
              { label: 'Jobs Today', value: searchResults.length.toString(), color: COLORS.yellow },
              { label: 'Portals', value: '50+', color: COLORS.pink },
              { label: 'Match Avg', value: searchResults.length > 0
                ? `${Math.round(searchResults.reduce((a, j) => a + (j.matchScore ?? 0), 0) / searchResults.length)}%`
                : '--', color: COLORS.white },
            ].map((stat) => (
              <ComicCard
                key={stat.label}
                style={styles.statCard}
                shadowOffset={2}
                backgroundColor={COLORS.white}
              >
                <Text style={[styles.statValue, { color: stat.color === COLORS.white ? COLORS.teal : stat.color }]}>
                  {stat.value}
                </Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </ComicCard>
            ))}
          </View>
        </LinearGradient>

        {/* ── Resume / ATS Card ── */}
        {latestResume ? (
          <View style={styles.section}>
            <ComicCard
              style={styles.resumeCard}
              backgroundColor={COLORS.yellowLight}
            >
              <View style={styles.resumeRow}>
                <View style={styles.resumeInfo}>
                  <Text style={styles.resumeTitle}>Your Resume</Text>
                  <Text style={styles.resumeName} numberOfLines={1}>
                    {latestResume.fileName}
                  </Text>
                  <View style={[
                    styles.resumeStatus,
                    { backgroundColor: latestResume.status === 'ready' ? COLORS.successLight : COLORS.warningLight }
                  ]}>
                    <Text style={[
                      styles.resumeStatusText,
                      { color: latestResume.status === 'ready' ? COLORS.success : COLORS.warning }
                    ]}>
                      {latestResume.status === 'ready' ? '✅ Parsed & Ready' :
                       latestResume.status === 'parsing' ? '⏳ Parsing...' : '❌ Error'}
                    </Text>
                  </View>
                </View>

                {atsScore !== undefined ? (
                  <TouchableOpacity
                    onPress={() => nav.navigate('Resume', { screen: 'ATSScore', params: { resumeId: latestResume.id } })}
                    accessibilityLabel={`ATS Score ${atsScore}. Tap to view details`}
                  >
                    <ATSRing score={atsScore} size={90} strokeWidth={10} />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.noScore}>
                    <Ionicons name="hourglass-outline" size={32} color={COLORS.gray400} />
                    <Text style={styles.noScoreText}>Analyzing...</Text>
                  </View>
                )}
              </View>

              {atsScore !== undefined && atsScore < 80 && (
                <TouchableOpacity
                  style={styles.improveBanner}
                  onPress={() => nav.navigate('Resume', { screen: 'ATSScore', params: { resumeId: latestResume.id } })}
                  accessibilityLabel="View improvement suggestions"
                >
                  <Ionicons name="bulb-outline" size={16} color={COLORS.yellowDark} />
                  <Text style={styles.improveBannerText}>
                    {latestResume.atsScore?.improvements.length ?? 0} improvement suggestions available →
                  </Text>
                </TouchableOpacity>
              )}
            </ComicCard>
          </View>
        ) : (
          <View style={styles.section}>
            <ComicCard style={styles.uploadPrompt} backgroundColor={COLORS.pinkLight}>
              <Text style={styles.uploadPromptTitle}>Upload Your Resume 📄</Text>
              <Text style={styles.uploadPromptSub}>
                Get AI-powered ATS scoring and job matching across 50+ portals
              </Text>
              <ComicButton
                label="Upload Resume"
                onPress={() => nav.navigate('Resume', { screen: 'ResumeUpload' })}
                variant="pink"
                size="md"
                icon={<Ionicons name="cloud-upload-outline" size={18} color={COLORS.white} />}
              />
            </ComicCard>
          </View>
        )}

        {/* ── Source Portals Scroll ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Searching across</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sourcesRow}
          >
            {SOURCE_BADGES.map((s) => (
              <View
                key={s.label}
                style={[styles.sourceBadge, { backgroundColor: s.bg }]}
              >
                <Text style={[styles.sourceText, { color: s.color }]}>{s.label}</Text>
              </View>
            ))}
            <View style={styles.sourceBadgeMore}>
              <Text style={styles.sourceMoreText}>+42 more</Text>
            </View>
          </ScrollView>
        </View>

        {/* ── Latest Job Matches ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Today's Matches{' '}
              {searchResults.length > 0 && (
                <Text style={styles.sectionCount}>({searchResults.length})</Text>
              )}
            </Text>
            <TouchableOpacity onPress={() => nav.navigate('Search')} accessibilityLabel="See all jobs">
              <Text style={styles.seeAll}>See All →</Text>
            </TouchableOpacity>
          </View>

          {searchResults.length === 0 ? (
            <ComicCard style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🔍</Text>
              <Text style={styles.emptyTitle}>No jobs yet</Text>
              <Text style={styles.emptySubtitle}>
                Upload your resume to get personalized job matches
              </Text>
            </ComicCard>
          ) : (
            searchResults.slice(0, 5).map((job) => (
              <JobCard
                key={job.id}
                job={job}
                onPress={handleJobPress}
                onSave={handleJobSave}
                isSaved={isSaved(job.id)}
              />
            ))
          )}

          {searchResults.length > 5 && (
            <View style={styles.viewMoreBtn}>
              <ComicButton
                label={`View All ${searchResults.length} Jobs`}
                onPress={() => nav.navigate('Search')}
                variant="secondary"
                size="md"
                fullWidth
              />
            </View>
          )}
        </View>

        {/* Bottom padding */}
        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.offWhite },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    position: 'relative',
    overflow: 'hidden',
  },
  headerDots: {
    position: 'absolute',
    top: 0, right: 0, bottom: 0,
    flexDirection: 'row', flexWrap: 'wrap',
    padding: SPACING.md, gap: 12,
    opacity: 0.15,
  },
  headerDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: COLORS.white },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  greeting: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.tealLight },
  userName: { fontFamily: FONTS.black, fontSize: 26, color: COLORS.white },
  notifBtn: {
    width: 42, height: 42,
    borderRadius: BORDER.radius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center', justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', gap: SPACING.sm },
  statCard: { flex: 1, alignItems: 'center', padding: SPACING.sm },
  statValue: { fontFamily: FONTS.black, fontSize: 22, lineHeight: 26 },
  statLabel: { fontFamily: FONTS.medium, fontSize: 11, color: COLORS.gray500 },
  section: { paddingHorizontal: SPACING.md, marginTop: SPACING.lg },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.black },
  sectionCount: { color: COLORS.gray400 },
  seeAll: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.teal },
  resumeCard: { marginBottom: SPACING.sm },
  resumeRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  resumeInfo: { flex: 1 },
  resumeTitle: { fontFamily: FONTS.black, fontSize: 16, color: COLORS.black, marginBottom: 4 },
  resumeName: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.gray600, marginBottom: 8 },
  resumeStatus: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm, paddingVertical: 3,
    borderRadius: BORDER.radius.full,
  },
  resumeStatusText: { fontFamily: FONTS.bold, fontSize: 12 },
  noScore: { alignItems: 'center', gap: 4 },
  noScoreText: { fontFamily: FONTS.medium, fontSize: 11, color: COLORS.gray400 },
  improveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.yellowDark,
  },
  improveBannerText: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.yellowDark },
  uploadPrompt: { alignItems: 'center', gap: SPACING.sm },
  uploadPromptTitle: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.black },
  uploadPromptSub: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray600, textAlign: 'center' },
  sourcesRow: { paddingVertical: SPACING.sm, gap: SPACING.sm, paddingRight: SPACING.md },
  sourceBadge: {
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderRadius: BORDER.radius.full, borderWidth: 1.5, borderColor: COLORS.black,
  },
  sourceText: { fontFamily: FONTS.bold, fontSize: 13 },
  sourceBadgeMore: {
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderRadius: BORDER.radius.full, borderWidth: 1.5, borderColor: COLORS.black,
    backgroundColor: COLORS.black,
  },
  sourceMoreText: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.white },
  emptyCard: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.xl },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.black },
  emptySubtitle: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray500, textAlign: 'center' },
  viewMoreBtn: { paddingHorizontal: SPACING.md, marginTop: SPACING.sm },
});
