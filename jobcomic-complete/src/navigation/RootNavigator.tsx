// src/navigation/RootNavigator.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuthStore } from '../store/authStore';
import { COLORS, FONTS, BORDER, SHADOWS } from '../constants/theme';

// Auth Screens
import { WelcomeScreen } from '../screens/auth/WelcomeScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';

// Main Screens
import { DashboardScreen } from '../screens/home/DashboardScreen';
import { SearchScreen } from '../screens/search/SearchScreen';
import { JobDetailScreen } from '../screens/jobs/JobDetailScreen';
import { ResumeListScreen } from '../screens/resume/ResumeListScreen';
import { ResumeUploadScreen } from '../screens/resume/ResumeUploadScreen';
import { ATSScoreScreen } from '../screens/resume/ATSScoreScreen';
import { SavedJobsScreen } from '../screens/jobs/SavedJobsScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';

import {
  RootStackParamList,
  AuthStackParamList,
  MainTabParamList,
} from '../types';

const Root = createNativeStackNavigator<RootStackParamList>();
const Auth = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <Auth.Navigator screenOptions={{ headerShown: false }}>
      <Auth.Screen name="Welcome" component={WelcomeScreen} />
      <Auth.Screen name="Login" component={LoginScreen} />
      <Auth.Screen name="Register" component={RegisterScreen} />
    </Auth.Navigator>
  );
}

function TabBar({
  state,
  descriptors,
  navigation,
}: {
  state: any;
  descriptors: any;
  navigation: any;
}) {
  const tabs: Array<{
    name: keyof MainTabParamList;
    icon: string;
    iconActive: string;
    label: string;
  }> = [
    { name: 'Home', icon: 'home-outline', iconActive: 'home', label: 'Home' },
    { name: 'Search', icon: 'search-outline', iconActive: 'search', label: 'Search' },
    { name: 'Resume', icon: 'document-text-outline', iconActive: 'document-text', label: 'Resume' },
    { name: 'Saved', icon: 'bookmark-outline', iconActive: 'bookmark', label: 'Saved' },
    { name: 'Profile', icon: 'person-outline', iconActive: 'person', label: 'Me' },
  ];

  return (
    <View style={tabStyles.container}>
      <View style={tabStyles.shadow} />
      <View style={tabStyles.bar}>
        {state.routes.map((route: any, index: number) => {
          const tab = tabs[index];
          const isFocused = state.index === index;

          return (
            <View key={route.key} style={tabStyles.tab}>
              {isFocused && <View style={tabStyles.activePill} />}
              <Text
                onPress={() => navigation.navigate(route.name)}
                accessibilityRole="button"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: isFocused }}
              >
                <Ionicons
                  name={(isFocused ? tab.iconActive : tab.icon) as any}
                  size={24}
                  color={isFocused ? COLORS.teal : COLORS.gray400}
                />
              </Text>
              <Text style={[tabStyles.label, isFocused && tabStyles.labelActive]}>
                {tab.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const tabStyles = StyleSheet.create({
  container: {
    position: 'relative',
    paddingBottom: 0,
  },
  shadow: {
    position: 'absolute',
    top: -3,
    left: 3,
    right: -3,
    bottom: -3,
    backgroundColor: COLORS.black,
    borderTopLeftRadius: BORDER.radius.xl,
    borderTopRightRadius: BORDER.radius.xl,
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
    borderRightWidth: 2.5,
    borderColor: COLORS.black,
    borderTopLeftRadius: BORDER.radius.xl,
    borderTopRightRadius: BORDER.radius.xl,
    paddingTop: 8,
    paddingBottom: 24,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: -2,
    width: 32,
    height: 3,
    backgroundColor: COLORS.teal,
    borderRadius: BORDER.radius.full,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: COLORS.gray400,
    marginTop: 2,
  },
  labelActive: {
    color: COLORS.teal,
  },
});

function MainNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen name="Search" component={SearchStack} />
      <Tab.Screen name="Resume" component={ResumeStack} />
      <Tab.Screen name="Saved" component={SavedJobsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const HomeStackNav = createNativeStackNavigator();
function HomeStack() {
  return (
    <HomeStackNav.Navigator screenOptions={{ headerShown: false }}>
      <HomeStackNav.Screen name="Dashboard" component={DashboardScreen} />
      <HomeStackNav.Screen name="JobDetail" component={JobDetailScreen} />
    </HomeStackNav.Navigator>
  );
}

const SearchStackNav = createNativeStackNavigator();
function SearchStack() {
  return (
    <SearchStackNav.Navigator screenOptions={{ headerShown: false }}>
      <SearchStackNav.Screen name="SearchMain" component={SearchScreen} />
      <SearchStackNav.Screen name="JobDetail" component={JobDetailScreen} />
    </SearchStackNav.Navigator>
  );
}

const ResumeStackNav = createNativeStackNavigator();
function ResumeStack() {
  return (
    <ResumeStackNav.Navigator screenOptions={{ headerShown: false }}>
      <ResumeStackNav.Screen name="ResumeList" component={ResumeListScreen} />
      <ResumeStackNav.Screen name="ResumeUpload" component={ResumeUploadScreen} />
      <ResumeStackNav.Screen name="ATSScore" component={ATSScoreScreen} />
    </ResumeStackNav.Navigator>
  );
}

export function RootNavigator() {
  const { user, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.teal }}>
        <ActivityIndicator color={COLORS.white} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Root.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Root.Screen name="Main" component={MainNavigator} />
        ) : (
          <Root.Screen name="Auth" component={AuthNavigator} />
        )}
      </Root.Navigator>
    </NavigationContainer>
  );
}
