// src/screens/jobs/SavedJobsScreen.tsx
import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ComicCard } from '../../components/common/ComicCard';
import { ComicButton } from '../../components/common/ComicButton';
import { JobCard } from '../../components/cards/JobCard';
import { useJobStore } from '../../store/jobStore';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Job } from '../../types';

export function SavedJobsScreen() {
  const nav = useNavigation<any>();
  const { savedJobs, toggleSaveJob } = useJobStore();

  const handleJobPress = useCallback((job: Job) => {
    nav.navigate('Home', {
      screen: 'JobDetail',
      params: { job },
    });
  }, [nav]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>🔖 Saved Jobs</Text>
        <Text style={styles.subtitle}>{savedJobs.length} saved</Text>
      </View>

      <FlatList
        data={savedJobs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <JobCard
            job={item}
            onPress={handleJobPress}
            onSave={toggleSaveJob}
            isSaved
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <ComicCard style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🔖</Text>
              <Text style={styles.emptyTitle}>No Saved Jobs Yet</Text>
              <Text style={styles.emptyText}>
                Save jobs from search results to review and apply later
              </Text>
              <ComicButton
                label="Find Jobs"
                onPress={() => nav.navigate('Search')}
                variant="primary"
                size="md"
              />
            </ComicCard>
          </View>
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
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
  subtitle: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.gray500 },
  list: { padding: SPACING.md, paddingTop: SPACING.md, flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center', padding: SPACING.md },
  emptyCard: { alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.xl },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontFamily: FONTS.black, fontSize: 20, color: COLORS.black },
  emptyText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray500, textAlign: 'center', lineHeight: 22 },
});
