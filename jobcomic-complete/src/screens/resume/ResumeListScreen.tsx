// src/screens/resume/ResumeListScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ComicCard } from '../../components/common/ComicCard';
import { ComicButton } from '../../components/common/ComicButton';
import { ATSRing } from '../../components/common/ATSRing';
import { useAuthStore } from '../../store/authStore';
import { resumeService } from '../../services/resumeService';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { Resume } from '../../types';
import { formatDistanceToNow } from 'date-fns';

export function ResumeListScreen() {
  const nav = useNavigation<any>();
  const { user } = useAuthStore();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadResumes = useCallback(async () => {
    if (!user) return;
    try {
      const data = await resumeService.getUserResumes(user.id);
      setResumes(data);
    } catch { /* silent */ } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { loadResumes(); }, [loadResumes]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadResumes();
    setRefreshing(false);
  }, [loadResumes]);

  const getStatusColor = (status: Resume['status']) => {
    switch (status) {
      case 'ready': return COLORS.success;
      case 'parsing': return COLORS.warning;
      case 'error': return COLORS.error;
      default: return COLORS.gray400;
    }
  };

  const getStatusIcon = (status: Resume['status']) => {
    switch (status) {
      case 'ready': return 'checkmark-circle';
      case 'parsing': return 'hourglass-outline';
      case 'error': return 'alert-circle-outline';
      default: return 'cloud-upload-outline';
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>📄 My Resumes</Text>
          <Text style={styles.subtitle}>Upload, parse & score your resume</Text>
        </View>
        <ComicButton
          label="Upload"
          onPress={() => nav.navigate('ResumeUpload')}
          variant="pink"
          size="sm"
          icon={<Ionicons name="add" size={16} color={COLORS.white} />}
        />
      </View>

      <FlatList
        data={resumes}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.teal} />}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <ComicCard style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>📭</Text>
                <Text style={styles.emptyTitle}>No Resumes Yet</Text>
                <Text style={styles.emptyText}>
                  Upload your resume to unlock AI-powered job matching across 50+ portals
                </Text>
                <ComicButton
                  label="Upload My Resume"
                  onPress={() => nav.navigate('ResumeUpload')}
                  variant="pink"
                  size="md"
                  icon={<Ionicons name="cloud-upload-outline" size={18} color={COLORS.white} />}
                />
              </ComicCard>

              {/* Tips */}
              <View style={styles.tips}>
                <Text style={styles.tipsTitle}>💡 Tips for a great ATS score</Text>
                {[
                  'Use standard section headers (Experience, Education, Skills)',
                  'Include keywords from job descriptions you want to apply to',
                  'Use quantifiable achievements (e.g., "Grew revenue by 40%")',
                  'Avoid tables, images, and graphics in your resume',
                  'Keep formatting clean with consistent fonts',
                ].map((tip, i) => (
                  <View key={i} style={styles.tip}>
                    <Text style={styles.tipNum}>{i + 1}.</Text>
                    <Text style={styles.tipText}>{tip}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => item.status === 'ready'
              ? nav.navigate('ATSScore', { resumeId: item.id })
              : null}
            activeOpacity={0.9}
            accessibilityLabel={`Resume: ${item.fileName}`}
          >
            <ComicCard style={styles.resumeCard}>
              <View style={styles.resumeHeader}>
                <View style={styles.fileIcon}>
                  <Ionicons name="document-text" size={28} color={COLORS.teal} />
                </View>
                <View style={styles.resumeInfo}>
                  <Text style={styles.resumeName} numberOfLines={1}>{item.fileName}</Text>
                  <View style={styles.statusRow}>
                    <Ionicons
                      name={getStatusIcon(item.status) as any}
                      size={14}
                      color={getStatusColor(item.status)}
                    />
                    <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                      {item.status === 'ready' ? 'Ready' :
                       item.status === 'parsing' ? 'Analyzing...' :
                       item.status === 'uploading' ? 'Uploading...' : 'Error'}
                    </Text>
                    <Text style={styles.uploadedAt}>
                      • {item.uploadedAt
                        ? formatDistanceToNow(new Date(item.uploadedAt), { addSuffix: true })
                        : 'Just now'}
                    </Text>
                  </View>
                </View>

                {item.atsScore && (
                  <ATSRing score={item.atsScore.overall} size={60} strokeWidth={7} animated={false} />
                )}
              </View>

              {item.parsedData && (
                <>
                  <View style={styles.divider} />
                  <View style={styles.parsedData}>
                    <Text style={styles.parsedLabel}>Skills detected:</Text>
                    <Text style={styles.parsedSkills} numberOfLines={1}>
                      {item.parsedData.skills.slice(0, 6).join(' • ')}
                    </Text>
                  </View>
                </>
              )}

              {item.status === 'ready' && (
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.cardAction}
                    onPress={() => nav.navigate('ATSScore', { resumeId: item.id })}
                    accessibilityLabel="View ATS Score"
                  >
                    <Ionicons name="analytics-outline" size={16} color={COLORS.teal} />
                    <Text style={[styles.cardActionText, { color: COLORS.teal }]}>ATS Score</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.cardAction}
                    onPress={() => nav.navigate('SearchMain', { initialKeywords: item.parsedData?.keywords })}
                    accessibilityLabel="Find matching jobs"
                  >
                    <Ionicons name="search-outline" size={16} color={COLORS.pink} />
                    <Text style={[styles.cardActionText, { color: COLORS.pink }]}>Find Jobs</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ComicCard>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.offWhite },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 2, borderBottomColor: COLORS.black,
  },
  title: { fontFamily: FONTS.black, fontSize: 22, color: COLORS.black },
  subtitle: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.gray500 },
  list: { padding: SPACING.md, gap: SPACING.md, flexGrow: 1 },
  resumeCard: { gap: SPACING.sm },
  resumeHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  fileIcon: {
    width: 52, height: 52, borderRadius: BORDER.radius.md,
    backgroundColor: COLORS.tealLight,
    borderWidth: 2, borderColor: COLORS.teal,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  resumeInfo: { flex: 1 },
  resumeName: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.black },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  statusText: { fontFamily: FONTS.bold, fontSize: 12 },
  uploadedAt: { fontFamily: FONTS.medium, fontSize: 11, color: COLORS.gray400 },
  divider: { height: 1.5, backgroundColor: COLORS.gray200 },
  parsedData: { gap: 2 },
  parsedLabel: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.gray500 },
  parsedSkills: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.black },
  cardActions: {
    flexDirection: 'row', gap: SPACING.sm,
    paddingTop: SPACING.sm, borderTopWidth: 1.5, borderTopColor: COLORS.gray100,
  },
  cardAction: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.xs, paddingVertical: SPACING.sm,
    borderRadius: BORDER.radius.md, borderWidth: 1.5, borderColor: COLORS.gray200,
  },
  cardActionText: { fontFamily: FONTS.bold, fontSize: 13 },
  empty: { gap: SPACING.lg },
  emptyCard: { alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.xl },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontFamily: FONTS.black, fontSize: 20, color: COLORS.black },
  emptyText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray500, textAlign: 'center', lineHeight: 22 },
  tips: {
    backgroundColor: COLORS.tealLight, borderRadius: BORDER.radius.lg,
    borderWidth: 2, borderColor: COLORS.teal, padding: SPACING.md, gap: SPACING.sm,
  },
  tipsTitle: { fontFamily: FONTS.black, fontSize: 15, color: COLORS.tealDark },
  tip: { flexDirection: 'row', gap: SPACING.sm },
  tipNum: { fontFamily: FONTS.black, fontSize: 13, color: COLORS.teal, width: 18 },
  tipText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.tealDark, flex: 1, lineHeight: 20 },
});
