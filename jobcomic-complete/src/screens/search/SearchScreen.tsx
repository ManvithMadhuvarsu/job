// src/screens/search/SearchScreen.tsx
import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { JobCard } from '../../components/cards/JobCard';
import { ComicCard } from '../../components/common/ComicCard';
import { ComicButton } from '../../components/common/ComicButton';
import { useJobStore } from '../../store/jobStore';
import { useAuthStore } from '../../store/authStore';
import { jobSearchService } from '../../services/jobSearchService';
import { COLORS, FONTS, SPACING, BORDER } from '../../constants/theme';
import { Job, JobSearchParams } from '../../types';

const DATE_FILTERS = [
  { label: '24hrs', value: '24h' as const },
  { label: '3 days', value: '3d' as const },
  { label: '7 days', value: '7d' as const },
  { label: '30 days', value: '30d' as const },
];

const WORK_TYPE_FILTERS = [
  { label: '🌍 Remote', value: 'remote' as const },
  { label: '🏙️ Hybrid', value: 'hybrid' as const },
  { label: '🏢 Onsite', value: 'onsite' as const },
];

const SECTOR_FILTERS = [
  { label: '🏛️ Government', value: 'government' as const },
  { label: '🚀 Startup', value: 'startup' as const },
  { label: '🏢 Private', value: 'private' as const },
];

export function SearchScreen() {
  const nav = useNavigation<any>();
  const { user } = useAuthStore();
  const {
    searchResults,
    setSearchResults,
    setSearching,
    isSearching,
    toggleSaveJob,
    savedJobs,
    addRecentSearch,
    recentSearches,
    setError,
  } = useJobStore();

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [selectedDate, setSelectedDate] = useState<'24h' | '3d' | '7d' | '30d'>('24h');
  const [selectedWorkTypes, setSelectedWorkTypes] = useState<Set<string>>(new Set(['remote', 'hybrid', 'onsite']));
  const [selectedSectors, setSelectedSectors] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setSearching(true);
    addRecentSearch(query.trim());

    try {
      const params: JobSearchParams = {
        keywords: query.trim().split(/\s+/),
        location: location.trim() || undefined,
        datePosted: selectedDate,
        workType: selectedWorkTypes.size > 0
          ? Array.from(selectedWorkTypes) as any[]
          : undefined,
        sector: selectedSectors.size > 0
          ? Array.from(selectedSectors) as any[]
          : undefined,
      };

      const results = await jobSearchService.search(params);
      setSearchResults(results);
      setError(null);
    } catch (err: any) {
      setError(err.message ?? 'Search failed. Please try again.');
    } finally {
      setSearching(false);
    }
  }, [query, location, selectedDate, selectedWorkTypes, selectedSectors]);

  const toggleWorkType = useCallback((type: string) => {
    setSelectedWorkTypes((prev) => {
      const next = new Set(prev);
      next.has(type) ? next.delete(type) : next.add(type);
      return next;
    });
  }, []);

  const toggleSector = useCallback((s: string) => {
    setSelectedSectors((prev) => {
      const next = new Set(prev);
      next.has(s) ? next.delete(s) : next.add(s);
      return next;
    });
  }, []);

  const isSaved = useCallback((jobId: string) =>
    savedJobs.some((j) => j.id === jobId), [savedJobs]);

  const handleJobPress = useCallback((job: Job) => {
    nav.navigate('JobDetail', { job });
  }, [nav]);

  const renderHeader = () => (
    <View>
      {/* Search Bar */}
      <View style={styles.searchBar}>
        <View style={styles.searchInputRow}>
          <Ionicons name="search-outline" size={20} color={COLORS.gray400} />
          <TextInput
            ref={inputRef}
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Job title, skills, keywords..."
            placeholderTextColor={COLORS.gray300}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
            accessibilityLabel="Search jobs"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={COLORS.gray300} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.searchInputRow}>
          <Ionicons name="location-outline" size={20} color={COLORS.gray400} />
          <TextInput
            style={styles.searchInput}
            value={location}
            onChangeText={setLocation}
            placeholder="Location (leave blank for remote)"
            placeholderTextColor={COLORS.gray300}
            accessibilityLabel="Location filter"
          />
        </View>

        <View style={styles.searchActions}>
          <ComicButton
            label="Search All Portals"
            onPress={handleSearch}
            variant="primary"
            size="md"
            isLoading={isSearching}
            fullWidth
            icon={<Ionicons name="flash-outline" size={16} color={COLORS.white} />}
          />
          <TouchableOpacity
            style={[styles.filterBtn, showFilters && styles.filterBtnActive]}
            onPress={() => setShowFilters((v) => !v)}
            accessibilityLabel="Toggle filters"
          >
            <Ionicons name="options-outline" size={20} color={showFilters ? COLORS.white : COLORS.black} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filters Panel */}
      {showFilters && (
        <ComicCard style={styles.filtersPanel} backgroundColor={COLORS.yellowLight}>
          <Text style={styles.filterGroupLabel}>📅 Date Posted</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filterChips}>
              {DATE_FILTERS.map((f) => (
                <TouchableOpacity
                  key={f.value}
                  style={[styles.filterChip, selectedDate === f.value && styles.filterChipActive]}
                  onPress={() => setSelectedDate(f.value)}
                  accessibilityLabel={`Filter by ${f.label}`}
                  accessibilityState={{ selected: selectedDate === f.value }}
                >
                  <Text style={[styles.filterChipText, selectedDate === f.value && styles.filterChipTextActive]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.filterGroupLabel}>💼 Work Type</Text>
          <View style={styles.filterChips}>
            {WORK_TYPE_FILTERS.map((f) => (
              <TouchableOpacity
                key={f.value}
                style={[styles.filterChip, selectedWorkTypes.has(f.value) && styles.filterChipActive]}
                onPress={() => toggleWorkType(f.value)}
                accessibilityLabel={`Toggle ${f.label} filter`}
                accessibilityState={{ selected: selectedWorkTypes.has(f.value) }}
              >
                <Text style={[styles.filterChipText, selectedWorkTypes.has(f.value) && styles.filterChipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterGroupLabel}>🏢 Sector</Text>
          <View style={styles.filterChips}>
            {SECTOR_FILTERS.map((f) => (
              <TouchableOpacity
                key={f.value}
                style={[styles.filterChip, selectedSectors.has(f.value) && styles.filterChipActive]}
                onPress={() => toggleSector(f.value)}
                accessibilityLabel={`Toggle ${f.label} sector`}
                accessibilityState={{ selected: selectedSectors.has(f.value) }}
              >
                <Text style={[styles.filterChipText, selectedSectors.has(f.value) && styles.filterChipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ComicCard>
      )}

      {/* Recent Searches */}
      {searchResults.length === 0 && !isSearching && recentSearches.length > 0 && (
        <View style={styles.recentSection}>
          <Text style={styles.recentTitle}>Recent Searches</Text>
          <View style={styles.recentChips}>
            {recentSearches.slice(0, 6).map((s) => (
              <TouchableOpacity
                key={s}
                style={styles.recentChip}
                onPress={() => { setQuery(s); handleSearch(); }}
                accessibilityLabel={`Search for ${s}`}
              >
                <Ionicons name="time-outline" size={13} color={COLORS.gray400} />
                <Text style={styles.recentChipText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Results header */}
      {searchResults.length > 0 && (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {searchResults.length} jobs found
          </Text>
          <Text style={styles.resultsSub}>Across LinkedIn, Indeed, Google Jobs, Company Pages +more</Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Page Title */}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>🔍 Job Search</Text>
        <Text style={styles.pageSubtitle}>50+ portals. One search.</Text>
      </View>

      {isSearching ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.teal} />
          <Text style={styles.loadingText}>Searching LinkedIn, Indeed,{'\n'}Glassdoor, Google Jobs, and 46 more...</Text>
        </View>
      ) : (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <JobCard
              job={item}
              onPress={handleJobPress}
              onSave={toggleSaveJob}
              isSaved={isSaved(item.id)}
            />
          )}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            query.length > 0 ? null : (
              <ComicCard style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>🌐</Text>
                <Text style={styles.emptyTitle}>Search Everything</Text>
                <Text style={styles.emptyText}>
                  Search across LinkedIn, Indeed, Google Jobs, Glassdoor, Naukri, Remote.co, USAJobs, company career pages, and 42 more portals.
                </Text>
              </ComicCard>
            )
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.offWhite },
  pageHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.black,
    backgroundColor: COLORS.white,
  },
  pageTitle: { fontFamily: FONTS.black, fontSize: 22, color: COLORS.black },
  pageSubtitle: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.gray500 },
  searchBar: {
    margin: SPACING.md,
    gap: SPACING.sm,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER.radius.md,
    borderWidth: BORDER.width.regular,
    borderColor: COLORS.black,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    shadowColor: COLORS.black,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.black,
    paddingVertical: 4,
  },
  searchActions: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'center' },
  filterBtn: {
    width: 48, height: 48,
    borderRadius: BORDER.radius.md,
    borderWidth: BORDER.width.regular,
    borderColor: COLORS.black,
    backgroundColor: COLORS.white,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1, shadowRadius: 0, elevation: 4,
    flexShrink: 0,
  },
  filterBtnActive: { backgroundColor: COLORS.teal },
  filtersPanel: { marginHorizontal: SPACING.md, marginBottom: SPACING.md, gap: SPACING.sm },
  filterGroupLabel: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.gray600 },
  filterChips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  filterChip: {
    paddingHorizontal: SPACING.sm, paddingVertical: 6,
    borderRadius: BORDER.radius.full,
    borderWidth: 1.5, borderColor: COLORS.black,
    backgroundColor: COLORS.white,
  },
  filterChipActive: { backgroundColor: COLORS.teal },
  filterChipText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.black },
  filterChipTextActive: { color: COLORS.white },
  recentSection: { paddingHorizontal: SPACING.md, marginBottom: SPACING.md },
  recentTitle: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.gray600, marginBottom: SPACING.sm },
  recentChips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  recentChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: SPACING.sm, paddingVertical: 6,
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER.radius.full,
    borderWidth: 1, borderColor: COLORS.gray200,
  },
  recentChipText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.gray500 },
  resultsHeader: { paddingHorizontal: SPACING.md, marginBottom: SPACING.sm },
  resultsCount: { fontFamily: FONTS.black, fontSize: 16, color: COLORS.black },
  resultsSub: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.gray400 },
  list: { paddingBottom: SPACING.xxl },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  loadingText: { fontFamily: FONTS.bold, fontSize: 15, color: COLORS.gray500, textAlign: 'center', lineHeight: 22 },
  emptyCard: { margin: SPACING.md, alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.xl },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontFamily: FONTS.black, fontSize: 20, color: COLORS.black },
  emptyText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.gray500, textAlign: 'center', lineHeight: 22 },
});
