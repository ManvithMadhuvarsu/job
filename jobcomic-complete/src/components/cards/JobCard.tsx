// src/components/cards/JobCard.tsx
import React, { memo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Job } from '../../types';
import { ComicCard } from '../common/ComicCard';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { jobSearchService } from '../../services/jobSearchService';
import { formatDistanceToNow } from 'date-fns';

interface JobCardProps {
  job: Job;
  onPress: (job: Job) => void;
  onSave?: (job: Job) => void;
  isSaved?: boolean;
}

function getMatchColor(score: number): string {
  if (score >= 80) return COLORS.atsHigh;
  if (score >= 60) return COLORS.atsMid;
  return COLORS.atsLow;
}

function getWorkTypeBadge(type: Job['workType']): { label: string; color: string; bg: string } {
  switch (type) {
    case 'remote':
      return { label: '🌍 Remote', color: COLORS.tealDark, bg: COLORS.tealLight };
    case 'hybrid':
      return { label: '🏙️ Hybrid', color: '#6B21A8', bg: '#F3E8FF' };
    case 'onsite':
      return { label: '🏢 Onsite', color: '#1D4ED8', bg: COLORS.infoLight };
  }
}

function getSectorBadge(sector: Job['sector']): { label: string; color: string; bg: string } | null {
  switch (sector) {
    case 'government':
      return { label: '🏛️ Gov', color: '#1D4ED8', bg: COLORS.infoLight };
    case 'startup':
      return { label: '🚀 Startup', color: '#B45309', bg: COLORS.warningLight };
    default:
      return null;
  }
}

export const JobCard = memo(function JobCard({
  job,
  onPress,
  onSave,
  isSaved = false,
}: JobCardProps) {
  const workTypeBadge = getWorkTypeBadge(job.workType);
  const sectorBadge = getSectorBadge(job.sector);
  const postedAgo = formatDistanceToNow(new Date(job.postedAt), { addSuffix: true });

  const handleSave = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSave?.(job);
  }, [job, onSave]);

  const handlePress = useCallback(() => {
    onPress(job);
  }, [job, onPress]);

  const salaryText = job.salary
    ? job.salary.period === 'hourly'
      ? `$${job.salary.min}–$${job.salary.max}/hr`
      : `$${((job.salary.min ?? 0) / 1000).toFixed(0)}k–$${((job.salary.max ?? 0) / 1000).toFixed(0)}k`
    : null;

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.9} accessibilityLabel={`${job.title} at ${job.company}`}>
      <ComicCard style={styles.card} shadowOffset={3}>
        {/* Header Row */}
        <View style={styles.header}>
          <View style={styles.companyInitial}>
            <Text style={styles.initialText}>
              {job.company.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.jobTitle} numberOfLines={1}>{job.title}</Text>
            <Text style={styles.company} numberOfLines={1}>{job.company}</Text>
            <Text style={styles.location} numberOfLines={1}>📍 {job.location}</Text>
          </View>

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, isSaved && styles.saveBtnActive]}
            onPress={handleSave}
            accessibilityLabel={isSaved ? 'Unsave job' : 'Save job'}
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={isSaved ? COLORS.pink : COLORS.gray400}
            />
          </TouchableOpacity>
        </View>

        {/* Badges row */}
        <View style={styles.badges}>
          <View style={[styles.badge, { backgroundColor: workTypeBadge.bg }]}>
            <Text style={[styles.badgeText, { color: workTypeBadge.color }]}>
              {workTypeBadge.label}
            </Text>
          </View>

          {sectorBadge && (
            <View style={[styles.badge, { backgroundColor: sectorBadge.bg }]}>
              <Text style={[styles.badgeText, { color: sectorBadge.color }]}>
                {sectorBadge.label}
              </Text>
            </View>
          )}

          <View style={[styles.badge, { backgroundColor: COLORS.gray100 }]}>
            <Text style={[styles.badgeText, { color: COLORS.gray500 }]}>
              {jobSearchService.getSourceLabel(job.source)}
            </Text>
          </View>

          {job.isEasyApply && (
            <View style={[styles.badge, { backgroundColor: COLORS.yellowLight }]}>
              <Text style={[styles.badgeText, { color: COLORS.yellowDark }]}>
                ⚡ Easy Apply
              </Text>
            </View>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            {salaryText && (
              <Text style={styles.salary}>{salaryText}</Text>
            )}
            <Text style={styles.postedAt}>{postedAgo}</Text>
          </View>

          {job.matchScore !== undefined && (
            <View style={[
              styles.matchChip,
              { backgroundColor: getMatchColor(job.matchScore) }
            ]}>
              <Text style={styles.matchText}>{job.matchScore}% Match</Text>
            </View>
          )}
        </View>
      </ComicCard>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  companyInitial: {
    width: 44,
    height: 44,
    borderRadius: BORDER.radius.md,
    backgroundColor: COLORS.teal,
    borderWidth: BORDER.width.regular,
    borderColor: COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  initialText: {
    fontFamily: FONTS.black,
    fontSize: 20,
    color: COLORS.white,
  },
  titleBlock: {
    flex: 1,
  },
  jobTitle: {
    fontFamily: FONTS.black,
    fontSize: 16,
    color: COLORS.black,
    lineHeight: 20,
  },
  company: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.gray600,
    marginTop: 2,
  },
  location: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.gray400,
    marginTop: 1,
  },
  saveBtn: {
    width: 32,
    height: 32,
    borderRadius: BORDER.radius.sm,
    borderWidth: BORDER.width.thin,
    borderColor: COLORS.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    flexShrink: 0,
  },
  saveBtnActive: {
    backgroundColor: COLORS.pinkLight,
    borderColor: COLORS.pink,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: BORDER.radius.full,
    borderWidth: 1,
    borderColor: COLORS.black,
  },
  badgeText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    gap: 2,
  },
  salary: {
    fontFamily: FONTS.black,
    fontSize: 14,
    color: COLORS.teal,
  },
  postedAt: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.gray400,
  },
  matchChip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER.radius.full,
    borderWidth: BORDER.width.thin,
    borderColor: COLORS.black,
  },
  matchText: {
    fontFamily: FONTS.black,
    fontSize: 12,
    color: COLORS.white,
  },
});
