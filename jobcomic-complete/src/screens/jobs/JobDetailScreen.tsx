// src/screens/jobs/JobDetailScreen.tsx
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ComicButton } from '../../components/common/ComicButton';
import { ComicCard } from '../../components/common/ComicCard';
import { useJobStore } from '../../store/jobStore';
import { useAuthStore } from '../../store/authStore';
import { jobSearchService } from '../../services/jobSearchService';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { Job } from '../../types';
import { formatDistanceToNow } from 'date-fns';

function getMatchColor(score: number) {
  if (score >= 80) return COLORS.atsHigh;
  if (score >= 60) return COLORS.atsMid;
  return COLORS.atsLow;
}

export function JobDetailScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<RouteProp<{ JobDetail: { job: Job } }, 'JobDetail'>>();
  const { job } = route.params;
  const { toggleSaveJob, savedJobs } = useJobStore();
  const { user } = useAuthStore();

  const isSaved = savedJobs.some((j) => j.id === job.id);

  const handleApply = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const supported = await Linking.canOpenURL(job.applyUrl);
    if (supported) {
      await Linking.openURL(job.applyUrl);
    } else {
      Alert.alert('Cannot Open Link', `Please visit: ${job.applyUrl}`);
    }
  }, [job.applyUrl]);

  const handleSave = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSaveJob(job);
  }, [job, toggleSaveJob]);

  const handleShare = useCallback(async () => {
    await Share.share({
      message: `Check out this job: ${job.title} at ${job.company}\n${job.applyUrl}`,
      title: `${job.title} - ${job.company}`,
    });
  }, [job]);

  const salaryText = job.salary
    ? job.salary.period === 'hourly'
      ? `$${job.salary.min}–$${job.salary.max}/hr`
      : `$${((job.salary.min ?? 0) / 1000).toFixed(0)}k – $${((job.salary.max ?? 0) / 1000).toFixed(0)}k/year`
    : 'Salary not listed';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => nav.goBack()}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.black} />
        </TouchableOpacity>

        <View style={styles.topBarActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={handleShare}
            accessibilityLabel="Share job"
          >
            <Ionicons name="share-outline" size={22} color={COLORS.black} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, isSaved && styles.iconBtnSaved]}
            onPress={handleSave}
            accessibilityLabel={isSaved ? 'Unsave job' : 'Save job'}
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={22}
              color={isSaved ? COLORS.pink : COLORS.black}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.companyLogo}>
            <Text style={styles.logoText}>{job.company.charAt(0)}</Text>
          </View>

          <Text style={styles.jobTitle}>{job.title}</Text>
          <Text style={styles.companyName}>{job.company}</Text>

          <View style={styles.heroBadges}>
            <View style={styles.heroBadge}>
              <Ionicons name="location-outline" size={13} color={COLORS.gray600} />
              <Text style={styles.heroBadgeText}>{job.location}</Text>
            </View>
            <View style={styles.heroBadge}>
              <Ionicons name="time-outline" size={13} color={COLORS.gray600} />
              <Text style={styles.heroBadgeText}>
                {formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })}
              </Text>
            </View>
            <View style={[styles.heroBadge, { backgroundColor: COLORS.tealLight }]}>
              <Text style={[styles.heroBadgeText, { color: COLORS.tealDark }]}>
                {jobSearchService.getSourceLabel(job.source)}
              </Text>
            </View>
          </View>
        </View>

        {/* Match Score */}
        {job.matchScore !== undefined && (
          <ComicCard
            style={styles.matchCard}
            backgroundColor={
              job.matchScore >= 80 ? COLORS.successLight :
              job.matchScore >= 60 ? COLORS.warningLight :
              COLORS.errorLight
            }
          >
            <View style={styles.matchRow}>
              <View style={styles.matchLeft}>
                <Text style={styles.matchLabel}>Resume Match</Text>
                <Text style={[styles.matchScore, { color: getMatchColor(job.matchScore) }]}>
                  {job.matchScore}%
                </Text>
              </View>
              <View style={styles.matchBar}>
                <View style={styles.matchBarBg} />
                <View
                  style={[
                    styles.matchBarFill,
                    {
                      width: `${job.matchScore}%` as any,
                      backgroundColor: getMatchColor(job.matchScore),
                    },
                  ]}
                />
              </View>
            </View>
          </ComicCard>
        )}

        {/* Key Info */}
        <View style={styles.section}>
          <View style={styles.infoGrid}>
            {[
              { icon: '💰', label: 'Salary', value: salaryText },
              { icon: '⏰', label: 'Type', value: job.employmentType === 'fulltime' ? 'Full Time' : job.employmentType },
              { icon: '🏢', label: 'Sector', value: job.sector ?? 'Private' },
              { icon: '🏗️', label: 'Size', value: job.companySize ?? 'N/A' },
            ].map((info) => (
              <ComicCard key={info.label} style={styles.infoCard} shadowOffset={2} padding={SPACING.sm}>
                <Text style={styles.infoIcon}>{info.icon}</Text>
                <Text style={styles.infoLabel}>{info.label}</Text>
                <Text style={styles.infoValue} numberOfLines={1}>{info.value}</Text>
              </ComicCard>
            ))}
          </View>
        </View>

        {/* Skills Required */}
        {job.skills.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Skills Required</Text>
            <View style={styles.skillsRow}>
              {job.skills.map((skill) => (
                <View key={skill} style={styles.skillChip}>
                  <Text style={styles.skillText}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Job Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Job Description</Text>
          <ComicCard style={styles.descCard}>
            <Text style={styles.descText}>{job.description}</Text>
          </ComicCard>
        </View>

        {/* Requirements */}
        {job.requirements.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Requirements</Text>
            <ComicCard style={styles.descCard}>
              {job.requirements.map((req, i) => (
                <View key={i} style={styles.reqRow}>
                  <Text style={styles.reqBullet}>•</Text>
                  <Text style={styles.reqText}>{req}</Text>
                </View>
              ))}
            </ComicCard>
          </View>
        )}

        {/* Apply URL display */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Application Link</Text>
          <ComicCard style={styles.urlCard} backgroundColor={COLORS.tealLight}>
            <Ionicons name="link-outline" size={16} color={COLORS.tealDark} />
            <Text style={styles.urlText} numberOfLines={2}>{job.applyUrl}</Text>
          </ComicCard>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Fixed Apply Button */}
      <View style={styles.applyBar}>
        <View style={styles.applyShadow} />
        <View style={styles.applyContent}>
          <ComicButton
            label={job.isEasyApply ? '⚡ Easy Apply Now' : '🚀 Apply Now'}
            onPress={handleApply}
            variant={job.isEasyApply ? 'yellow' : 'pink'}
            size="lg"
            fullWidth
          />
          <TouchableOpacity
            style={styles.saveFullBtn}
            onPress={handleSave}
            accessibilityLabel={isSaved ? 'Job saved' : 'Save for later'}
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={isSaved ? COLORS.pink : COLORS.gray500}
            />
            <Text style={[styles.saveFullText, isSaved && { color: COLORS.pink }]}>
              {isSaved ? 'Saved' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.offWhite },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 2, borderBottomColor: COLORS.black,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: BORDER.radius.md,
    borderWidth: 2, borderColor: COLORS.black, backgroundColor: COLORS.white,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.black, shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1, shadowRadius: 0, elevation: 3,
  },
  topBarActions: { flexDirection: 'row', gap: SPACING.sm },
  iconBtn: {
    width: 40, height: 40, borderRadius: BORDER.radius.md,
    borderWidth: 2, borderColor: COLORS.black, backgroundColor: COLORS.white,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.black, shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1, shadowRadius: 0, elevation: 3,
  },
  iconBtnSaved: { backgroundColor: COLORS.pinkLight, borderColor: COLORS.pink },
  hero: {
    alignItems: 'center', padding: SPACING.xl,
    backgroundColor: COLORS.white,
    borderBottomWidth: 2, borderBottomColor: COLORS.black,
  },
  companyLogo: {
    width: 72, height: 72, borderRadius: BORDER.radius.lg,
    backgroundColor: COLORS.teal,
    borderWidth: 3, borderColor: COLORS.black,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.md,
    shadowColor: COLORS.black, shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1, shadowRadius: 0, elevation: 5,
  },
  logoText: { fontFamily: FONTS.black, fontSize: 32, color: COLORS.white },
  jobTitle: { fontFamily: FONTS.black, fontSize: 22, color: COLORS.black, textAlign: 'center', lineHeight: 28 },
  companyName: { fontFamily: FONTS.bold, fontSize: 16, color: COLORS.gray600, marginTop: 4 },
  heroBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.md, justifyContent: 'center' },
  heroBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: SPACING.sm, paddingVertical: 4,
    backgroundColor: COLORS.gray100, borderRadius: BORDER.radius.full,
    borderWidth: 1, borderColor: COLORS.black,
  },
  heroBadgeText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.gray600 },
  matchCard: { margin: SPACING.md },
  matchRow: { gap: SPACING.sm },
  matchLeft: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  matchLabel: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.black },
  matchScore: { fontFamily: FONTS.black, fontSize: 22 },
  matchBar: { height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: COLORS.gray200, borderWidth: 1.5, borderColor: COLORS.black },
  matchBarBg: { ...StyleSheet.absoluteFillObject },
  matchBarFill: { height: '100%', borderRadius: 5 },
  section: { paddingHorizontal: SPACING.md, marginBottom: SPACING.lg },
  sectionTitle: { fontFamily: FONTS.black, fontSize: 16, color: COLORS.black, marginBottom: SPACING.sm },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  infoCard: { width: '47%', alignItems: 'center', gap: 2 },
  infoIcon: { fontSize: 20 },
  infoLabel: { fontFamily: FONTS.medium, fontSize: 11, color: COLORS.gray400 },
  infoValue: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.black, textAlign: 'center', textTransform: 'capitalize' },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  skillChip: {
    paddingHorizontal: SPACING.sm, paddingVertical: 5,
    backgroundColor: COLORS.tealLight,
    borderRadius: BORDER.radius.full, borderWidth: 1.5, borderColor: COLORS.teal,
  },
  skillText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.tealDark },
  descCard: {},
  descText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray700 as any, lineHeight: 22 },
  reqRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.xs },
  reqBullet: { fontFamily: FONTS.black, fontSize: 16, color: COLORS.teal },
  reqText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray700 as any, lineHeight: 22, flex: 1 },
  urlCard: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  urlText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.tealDark, flex: 1 },
  applyBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 2.5, borderTopColor: COLORS.black,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md, paddingBottom: 32,
  },
  applyShadow: {
    position: 'absolute', top: -4, left: 3, right: -3, bottom: 0,
    backgroundColor: COLORS.black,
  },
  applyContent: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'center' },
  saveFullBtn: {
    alignItems: 'center', justifyContent: 'center',
    width: 60, gap: 2,
  },
  saveFullText: {
    fontFamily: FONTS.bold, fontSize: 12, color: COLORS.gray500,
  },
});
