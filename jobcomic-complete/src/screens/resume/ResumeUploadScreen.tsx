// src/screens/resume/ResumeUploadScreen.tsx
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ComicButton } from '../../components/common/ComicButton';
import { ComicCard } from '../../components/common/ComicCard';
import { useAuthStore } from '../../store/authStore';
import { resumeService } from '../../services/resumeService';
import { notificationService } from '../../services/notificationService';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';

type UploadState = 'idle' | 'uploading' | 'parsing' | 'complete' | 'error';

export function ResumeUploadScreen() {
  const nav = useNavigation<any>();
  const { user } = useAuthStore();
  const [state, setState] = useState<UploadState>('idle');
  const [progress, setProgress] = useState(0);
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = useCallback(async () => {
    if (!user) return;
    setError(null);
    setState('uploading');
    setProgress(0);

    try {
      const resume = await resumeService.pickAndUpload(user.id, (p) => {
        setProgress(p);
        if (p === 100) setState('parsing');
      });

      setResumeId(resume.id);
      setState('complete');

      // Send notification when parsing completes
      // (In production, use Firestore real-time listener for when parsedData appears)
      setTimeout(async () => {
        await notificationService.sendATSReadyNotification(resume.fileName, 74);
      }, 3000);

    } catch (err: any) {
      if (err.message === 'User cancelled document picker') {
        setState('idle');
        return;
      }
      setError(err.message || 'Upload failed. Please try again.');
      setState('error');
    }
  }, [user]);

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
        <Text style={styles.headerTitle}>Upload Resume</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        {state === 'idle' && (
          <>
            {/* Upload Area */}
            <TouchableOpacity
              style={styles.dropZone}
              onPress={handleUpload}
              accessibilityLabel="Select resume file to upload"
            >
              <View style={styles.dropZoneShadow} />
              <LinearGradient
                colors={[COLORS.tealLight, COLORS.white]}
                style={styles.dropZoneInner}
              >
                <View style={styles.uploadIcon}>
                  <Ionicons name="cloud-upload-outline" size={48} color={COLORS.teal} />
                </View>
                <Text style={styles.dropZoneTitle}>Tap to Upload Resume</Text>
                <Text style={styles.dropZoneFormats}>PDF, DOC, DOCX supported</Text>

                {/* Animated dashes */}
                <View style={styles.dashedBorder} />
              </LinearGradient>
            </TouchableOpacity>

            {/* What happens next */}
            <ComicCard style={styles.stepsCard} backgroundColor={COLORS.yellowLight}>
              <Text style={styles.stepsTitle}>✨ What happens next?</Text>
              {[
                { step: '1', icon: '📤', title: 'Upload', desc: 'Your resume is securely uploaded' },
                { step: '2', icon: '🤖', title: 'AI Parses', desc: 'AI extracts skills, experience & keywords' },
                { step: '3', icon: '📊', title: 'ATS Score', desc: 'Get your ATS score + improvement tips' },
                { step: '4', icon: '🎯', title: 'Match Jobs', desc: 'Matched to jobs across 50+ portals' },
              ].map((s) => (
                <View key={s.step} style={styles.stepRow}>
                  <View style={styles.stepNum}>
                    <Text style={styles.stepNumText}>{s.step}</Text>
                  </View>
                  <Text style={styles.stepIcon}>{s.icon}</Text>
                  <View style={styles.stepText}>
                    <Text style={styles.stepTitle}>{s.title}</Text>
                    <Text style={styles.stepDesc}>{s.desc}</Text>
                  </View>
                </View>
              ))}
            </ComicCard>

            <ComicButton
              label="Select Resume File"
              onPress={handleUpload}
              variant="pink"
              size="lg"
              fullWidth
              icon={<Ionicons name="document-attach-outline" size={20} color={COLORS.white} />}
            />

            <Text style={styles.privacy}>
              🔒 Your resume is stored securely and never shared with third parties
            </Text>
          </>
        )}

        {(state === 'uploading' || state === 'parsing') && (
          <ComicCard style={styles.progressCard} backgroundColor={COLORS.tealLight}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressEmoji}>
                {state === 'uploading' ? '📤' : '🤖'}
              </Text>
              <Text style={styles.progressTitle}>
                {state === 'uploading' ? 'Uploading Resume...' : 'AI is Analyzing...'}
              </Text>
              <Text style={styles.progressSub}>
                {state === 'uploading'
                  ? 'Securely uploading your file'
                  : 'Extracting skills, experience & keywords'}
              </Text>
            </View>

            {/* Progress bar */}
            {state === 'uploading' && (
              <>
                <View style={styles.progressBarBg}>
                  <View style={[styles.progressBarFill, { width: `${progress}%` as any }]} />
                </View>
                <Text style={styles.progressPct}>{progress}%</Text>
              </>
            )}

            {state === 'parsing' && (
              <View style={styles.parsingSteps}>
                {[
                  'Extracting text from PDF...',
                  'Identifying skills & experience...',
                  'Detecting job titles & industries...',
                  'Calculating ATS score...',
                ].map((step, i) => (
                  <View key={step} style={styles.parsingStep}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                    <Text style={styles.parsingStepText}>{step}</Text>
                  </View>
                ))}
              </View>
            )}
          </ComicCard>
        )}

        {state === 'complete' && (
          <View style={styles.successContainer}>
            <ComicCard style={styles.successCard} backgroundColor={COLORS.successLight}>
              <Text style={styles.successEmoji}>🎉</Text>
              <Text style={styles.successTitle}>Resume Uploaded!</Text>
              <Text style={styles.successText}>
                Your resume is being analyzed. You'll get a notification when your ATS score is ready!
              </Text>
            </ComicCard>

            <View style={styles.successActions}>
              <ComicButton
                label="View ATS Score"
                onPress={() => resumeId && nav.navigate('ATSScore', { resumeId })}
                variant="primary"
                size="lg"
                fullWidth
              />
              <View style={{ height: SPACING.sm }} />
              <ComicButton
                label="Search Jobs Now"
                onPress={() => nav.navigate('Search')}
                variant="yellow"
                size="lg"
                fullWidth
              />
            </View>
          </View>
        )}

        {state === 'error' && (
          <ComicCard style={styles.errorCard} backgroundColor={COLORS.errorLight}>
            <Text style={styles.errorEmoji}>😕</Text>
            <Text style={styles.errorTitle}>Upload Failed</Text>
            <Text style={styles.errorText}>{error}</Text>
            <ComicButton
              label="Try Again"
              onPress={() => setState('idle')}
              variant="danger"
              size="md"
            />
          </ComicCard>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.offWhite },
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
  content: { flex: 1, padding: SPACING.md, gap: SPACING.lg },
  dropZone: { position: 'relative', height: 200 },
  dropZoneShadow: {
    position: 'absolute', top: 4, left: 4, right: -4, bottom: -4,
    backgroundColor: COLORS.black, borderRadius: BORDER.radius.xl,
  },
  dropZoneInner: {
    flex: 1, borderRadius: BORDER.radius.xl,
    borderWidth: 3, borderColor: COLORS.black, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
  },
  dashedBorder: {},
  uploadIcon: {
    width: 80, height: 80, borderRadius: BORDER.radius.full,
    backgroundColor: COLORS.white,
    borderWidth: 3, borderColor: COLORS.teal,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.black, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4,
  },
  dropZoneTitle: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.black },
  dropZoneFormats: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.gray500 },
  stepsCard: { gap: SPACING.sm },
  stepsTitle: { fontFamily: FONTS.black, fontSize: 16, color: COLORS.black },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  stepNum: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: COLORS.teal, borderWidth: 2, borderColor: COLORS.black,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  stepNumText: { fontFamily: FONTS.black, fontSize: 12, color: COLORS.white },
  stepIcon: { fontSize: 18 },
  stepText: { flex: 1 },
  stepTitle: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.black },
  stepDesc: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.gray500 },
  privacy: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.gray400, textAlign: 'center' },
  progressCard: { alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.xl },
  progressHeader: { alignItems: 'center', gap: SPACING.sm },
  progressEmoji: { fontSize: 56 },
  progressTitle: { fontFamily: FONTS.black, fontSize: 20, color: COLORS.black },
  progressSub: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray600, textAlign: 'center' },
  progressBarBg: {
    width: '100%', height: 16, backgroundColor: COLORS.white,
    borderRadius: 8, borderWidth: 2, borderColor: COLORS.black, overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%', backgroundColor: COLORS.teal, borderRadius: 8,
  },
  progressPct: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.teal },
  parsingSteps: { alignSelf: 'stretch', gap: SPACING.sm },
  parsingStep: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  parsingStepText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray700 as any },
  successContainer: { flex: 1, gap: SPACING.lg },
  successCard: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.xl },
  successEmoji: { fontSize: 64 },
  successTitle: { fontFamily: FONTS.black, fontSize: 24, color: COLORS.black },
  successText: { fontFamily: FONTS.medium, fontSize: 15, color: COLORS.gray600, textAlign: 'center', lineHeight: 22 },
  successActions: {},
  errorCard: { alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.xl },
  errorEmoji: { fontSize: 56 },
  errorTitle: { fontFamily: FONTS.black, fontSize: 20, color: COLORS.black },
  errorText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.error, textAlign: 'center' },
});
