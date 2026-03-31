// src/screens/profile/ProfileScreen.tsx
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ComicCard } from '../../components/common/ComicCard';
import { ComicButton } from '../../components/common/ComicButton';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import { notificationService } from '../../services/notificationService';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';

export function ProfileScreen() {
  const { user, preferences, updatePreferences, logout } = useAuthStore();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleToggleAlerts = useCallback(async (value: boolean) => {
    updatePreferences({ jobAlertEnabled: value });
    if (value) {
      await notificationService.registerBackgroundFetch();
    } else {
      await notificationService.unregisterBackgroundFetch();
    }
  }, [updatePreferences]);

  const handleLogout = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          await authService.logout();
          logout();
        },
      },
    ]);
  }, [logout]);

  const initials = user?.displayName
    ?.split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('') ?? '?';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>👤 Profile</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Avatar + Name */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.name}>{user?.displayName ?? 'Job Seeker'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        {/* Job Alert Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔔 Job Alerts</Text>
          <ComicCard style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Text style={styles.settingLabel}>Enable Job Alerts</Text>
                <Text style={styles.settingDesc}>Get notified about new matching jobs</Text>
              </View>
              <Switch
                value={preferences.jobAlertEnabled}
                onValueChange={handleToggleAlerts}
                trackColor={{ true: COLORS.teal, false: COLORS.gray300 }}
                thumbColor={COLORS.white}
                accessibilityLabel="Toggle job alerts"
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Text style={styles.settingLabel}>Alert Frequency</Text>
                <Text style={styles.settingDesc}>How often to check for new jobs</Text>
              </View>
              <View style={styles.frequencyBadge}>
                <Text style={styles.frequencyText}>Hourly</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Text style={styles.settingLabel}>Min Match Score</Text>
                <Text style={styles.settingDesc}>Only alert for jobs above this score</Text>
              </View>
              <Text style={styles.matchScoreValue}>{preferences.minMatchScore}%</Text>
            </View>
          </ComicCard>
        </View>

        {/* Work Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💼 Preferences</Text>
          <ComicCard style={styles.settingsCard}>
            <Text style={styles.prefLabel}>Preferred Work Types</Text>
            <View style={styles.prefChips}>
              {['remote', 'hybrid', 'onsite'].map((type) => {
                const isSelected = preferences.preferredWorkTypes.includes(type as any);
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.prefChip, isSelected && styles.prefChipActive]}
                    onPress={() => {
                      const current = preferences.preferredWorkTypes;
                      updatePreferences({
                        preferredWorkTypes: isSelected
                          ? current.filter((t) => t !== type)
                          : [...current, type as any],
                      });
                    }}
                    accessibilityLabel={`Toggle ${type} preference`}
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[styles.prefChipText, isSelected && styles.prefChipTextActive]}>
                      {type === 'remote' ? '🌍 Remote' : type === 'hybrid' ? '🏙️ Hybrid' : '🏢 Onsite'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ComicCard>
        </View>

        {/* Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Your Stats</Text>
          <View style={styles.statsGrid}>
            {[
              { label: 'Portals Searched', value: '50+', color: COLORS.teal },
              { label: 'Jobs Viewed', value: '--', color: COLORS.pink },
              { label: 'Applications', value: '--', color: COLORS.yellow },
            ].map((stat) => (
              <ComicCard key={stat.label} style={styles.statCard} padding={SPACING.sm} shadowOffset={2}>
                <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </ComicCard>
            ))}
          </View>
        </View>

        {/* Sign Out */}
        <View style={styles.section}>
          <ComicButton
            label="Sign Out"
            onPress={handleLogout}
            variant="danger"
            size="md"
            fullWidth
            isLoading={loggingOut}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>JobComic v1.0.0</Text>
          <Text style={styles.footerText}>Made with ❤️ and comic energy</Text>
        </View>

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.offWhite },
  header: {
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    backgroundColor: COLORS.white, borderBottomWidth: 2, borderBottomColor: COLORS.black,
  },
  title: { fontFamily: FONTS.black, fontSize: 22, color: COLORS.black },
  profileSection: {
    alignItems: 'center', paddingVertical: SPACING.xl,
    backgroundColor: COLORS.white,
    borderBottomWidth: 2, borderBottomColor: COLORS.black,
  },
  avatar: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: COLORS.teal,
    borderWidth: 3.5, borderColor: COLORS.black,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.md,
    shadowColor: COLORS.black, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 5,
  },
  avatarText: { fontFamily: FONTS.black, fontSize: 32, color: COLORS.white },
  name: { fontFamily: FONTS.black, fontSize: 22, color: COLORS.black },
  email: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray500 },
  section: { paddingHorizontal: SPACING.md, marginTop: SPACING.lg },
  sectionTitle: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.black, marginBottom: SPACING.sm },
  settingsCard: { gap: SPACING.sm },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  settingLeft: { flex: 1 },
  settingLabel: { fontFamily: FONTS.bold, fontSize: 15, color: COLORS.black },
  settingDesc: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.gray400 },
  divider: { height: 1.5, backgroundColor: COLORS.gray200 },
  frequencyBadge: {
    paddingHorizontal: SPACING.sm, paddingVertical: 4,
    backgroundColor: COLORS.tealLight, borderRadius: BORDER.radius.full,
    borderWidth: 1.5, borderColor: COLORS.teal,
  },
  frequencyText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.tealDark },
  matchScoreValue: { fontFamily: FONTS.black, fontSize: 18, color: COLORS.teal },
  prefLabel: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.gray600, marginBottom: SPACING.sm },
  prefChips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  prefChip: {
    paddingHorizontal: SPACING.sm, paddingVertical: SPACING.sm,
    borderRadius: BORDER.radius.full, borderWidth: 1.5, borderColor: COLORS.black,
    backgroundColor: COLORS.white,
  },
  prefChipActive: { backgroundColor: COLORS.teal },
  prefChipText: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.black },
  prefChipTextActive: { color: COLORS.white },
  statsGrid: { flexDirection: 'row', gap: SPACING.sm },
  statCard: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontFamily: FONTS.black, fontSize: 22 },
  statLabel: { fontFamily: FONTS.medium, fontSize: 11, color: COLORS.gray400, textAlign: 'center' },
  footer: { alignItems: 'center', gap: 4, marginTop: SPACING.xl },
  footerText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.gray300 },
});
