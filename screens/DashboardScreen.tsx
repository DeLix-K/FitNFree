import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { Tab } from '../components/AppShell';
import Icon, { ICON_SIZE, type IconName } from '../components/Icon';
import { getOuraData } from '../lib/oura';
import { fetchMyProgress, fetchChallenges, getChallengeStatus } from '../lib/challenges';
import { fetchSleepHistory } from '../lib/sleep';
import { getMyStats } from '../lib/streaks';
import { supabase } from '../lib/supabase';
import { dark, MIN_TOUCH, radius, space } from '../lib/theme';

// Real photo (Pixabay contributor via Pexels, free under the Pexels
// License, no attribution required) -- trainer coaching energy behind the
// AI Coach hero card instead of a flat color fill.
const COACH_HERO = require('../assets/photos/coach_hero.jpg');

export type DashboardData = {
  displayName: string;
  currentStreak: number;
  activeChallengeCount: number;
  wearableConnected: boolean;
  lastNightMinutes: number | null;
  focusPlanName: string | null;
};

function formatSleep(minutes: number | null): string {
  if (minutes == null) return 'No data';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

// Reading order matches how people use the app: train, then fuel and recover,
// then the account and shop.
const EXPLORE: { label: string; icon: IconName; tab: Tab }[] = [
  { label: 'Exercises', icon: 'dumbbell', tab: 'exercises' },
  { label: 'My Plans', icon: 'calendar', tab: 'plans' },
  { label: 'Outdoor', icon: 'pin', tab: 'outdoor' },
  { label: 'Nutrition', icon: 'apple', tab: 'nutrition' },
  { label: 'Wellness', icon: 'heart', tab: 'wellness' },
  { label: 'Progress', icon: 'trending', tab: 'progress' },
  { label: 'History', icon: 'clock', tab: 'history' },
  { label: 'Shop', icon: 'bag', tab: 'shop' },
  { label: 'Profile', icon: 'user', tab: 'profile' },
];

// Data loading is unchanged from the previous design; only the view below is new.
export default function DashboardScreen({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [stats, challenges, myProgress, sleep, oura, planRes] = await Promise.all([
        getMyStats().catch(() => ({ currentStreak: 0, totalWorkouts: 0, displayName: 'Fitness Fan' })),
        fetchChallenges().catch(() => []),
        fetchMyProgress().catch(() => []),
        fetchSleepHistory(3).catch(() => []),
        getOuraData().catch(() => ({ connected: false }) as const),
        supabase
          .from('workout_plans')
          .select('name')
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (cancelled) return;

      const myChallengeIds = new Set(myProgress.map((p) => p.challenge_id));
      const activeChallengeCount = challenges.filter(
        (c) => myChallengeIds.has(c.id) && getChallengeStatus(c) === 'active'
      ).length;

      setData({
        displayName: stats.displayName,
        currentStreak: stats.currentStreak,
        activeChallengeCount,
        wearableConnected: oura.connected,
        lastNightMinutes: sleep[0]?.duration_minutes ?? null,
        focusPlanName: (planRes.data as { name?: string } | null)?.name ?? null,
      });
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading || !data) {
    return (
      <View style={styles.centered} accessibilityLabel="Loading your dashboard">
        <ActivityIndicator color={dark.accent} />
      </View>
    );
  }

  return <DashboardView data={data} onNavigate={onNavigate} />;
}

export function DashboardView({
  data,
  onNavigate,
  hour = new Date().getHours(),
}: {
  data: DashboardData;
  onNavigate: (tab: Tab) => void;
  hour?: number;
}) {
  const { width } = useWindowDimensions();

  // One predictable content width per device class: full width on phones,
  // a centred column on tablets so cards don't stretch edge to edge.
  const gutter = width >= 600 ? space.xl : space.lg;
  const contentWidth = Math.min(width, 880) - gutter * 2;
  const statColumns = width >= 720 ? 4 : 2;
  const statWidth = Math.floor((contentWidth - space.md * (statColumns - 1)) / statColumns);
  const tileWidth = Math.floor((contentWidth - space.md * 2) / 3);

  const stats: {
    key: string;
    icon: IconName;
    label: string;
    value: string;
    unit?: string;
    tab: Tab;
    spoken: string;
  }[] = [
    {
      key: 'streak',
      icon: 'flame',
      label: 'Streak',
      value: String(data.currentStreak),
      unit: data.currentStreak === 1 ? 'day' : 'days',
      tab: 'progress',
      spoken: `Streak, ${data.currentStreak} ${data.currentStreak === 1 ? 'day' : 'days'}. Opens Progress.`,
    },
    {
      key: 'sleep',
      icon: 'moon',
      label: 'Last night',
      value: formatSleep(data.lastNightMinutes),
      tab: 'wellness',
      spoken: `Sleep last night, ${formatSleep(data.lastNightMinutes)}. Opens Wellness.`,
    },
    {
      key: 'challenges',
      icon: 'award',
      label: 'Challenges',
      value: String(data.activeChallengeCount),
      unit: 'active',
      tab: 'progress',
      spoken: `Challenges, ${data.activeChallengeCount} active. Opens Progress.`,
    },
    {
      key: 'wearable',
      icon: 'watch',
      label: 'Wearable',
      value: data.wearableConnected ? 'Connected' : 'Not connected',
      tab: 'wearables',
      spoken: `Wearable ${data.wearableConnected ? 'connected' : 'not connected'}. Opens Connected Devices.`,
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}>
      <View style={[styles.column, { width: contentWidth }]}>
        {/* Greeting */}
        <View style={styles.welcomeRow}>
          <View style={styles.avatar} aria-hidden>
            <Text style={styles.avatarText}>{initials(data.displayName) || '?'}</Text>
          </View>
          <View style={styles.welcomeTextWrap}>
            <Text style={styles.welcomeKicker}>{greeting(hour)},</Text>
            <Text style={styles.welcomeName} numberOfLines={2} accessibilityRole="header">
              {data.displayName}
            </Text>
          </View>
        </View>

        {/* Primary action: the AI Coach */}
        <Pressable
          style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
          onPress={() => onNavigate('coach')}
          accessibilityRole="button"
          accessibilityLabel={`Chat with your AI Coach${data.focusPlanName ? `. Focus for today: ${data.focusPlanName}` : ''}`}
        >
          <ImageBackground
            source={COACH_HERO}
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <LinearGradient colors={['rgba(10,10,10,0.5)', 'rgba(10,10,10,0.94)']} style={StyleSheet.absoluteFill} />
          <Text style={styles.heroKicker}>AI COACH</Text>
          <Text style={styles.heroTitle}>Hi {data.displayName}, I'm your AI Coach</Text>
          <Text style={styles.heroSubtitle}>I'm here to guide, motivate, and help you become your best.</Text>
          {data.focusPlanName ? (
            <View style={styles.focusChip}>
              <Text style={styles.focusChipLabel}>Focus for today</Text>
              <Text style={styles.focusChipValue} numberOfLines={2}>
                {data.focusPlanName}
              </Text>
            </View>
          ) : null}
          <View style={styles.heroButton}>
            <Icon name="chat" size={ICON_SIZE.sm} color="#0a0a0a" />
            <Text style={styles.heroButtonText}>Chat with Coach</Text>
            <Icon name="arrowRight" size={ICON_SIZE.sm} color="#0a0a0a" />
          </View>
        </Pressable>

        {/* Today at a glance */}
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Today
        </Text>
        <View style={styles.grid}>
          {stats.map((s) => (
            <Pressable
              key={s.key}
              style={({ pressed }) => [styles.statCard, { width: statWidth }, pressed && styles.pressed]}
              onPress={() => onNavigate(s.tab)}
              accessibilityRole="button"
              accessibilityLabel={s.spoken}
            >
              <View style={styles.statIconWrap}>
                <Icon name={s.icon} size={ICON_SIZE.md} color={dark.accent} />
              </View>
              <Text style={styles.statLabel}>{s.label}</Text>
              <View style={styles.statValueRow}>
                <Text
                  style={[
                    styles.statValue,
                    s.unit === undefined && s.value.length > 7 && styles.statValueText,
                    (s.value === 'No data' || s.value === 'Not connected') && styles.statValueEmpty,
                  ]}
                >
                  {s.value}
                </Text>
                {s.unit ? <Text style={styles.statUnit}>{s.unit}</Text> : null}
              </View>
            </Pressable>
          ))}
        </View>

        {/* Everything else */}
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Explore
        </Text>
        <View style={styles.grid}>
          {EXPLORE.map((tile) => (
            <Pressable
              key={tile.tab}
              style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && styles.pressed]}
              onPress={() => onNavigate(tile.tab)}
              accessibilityRole="button"
              accessibilityLabel={tile.label}
            >
              <Icon name={tile.icon} size={ICON_SIZE.lg} color={dark.accent} />
              <Text style={styles.tileLabel}>{tile.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Quiet nudge: a secondary action, so the Coach stays the one primary button */}
        <Pressable
          style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
          onPress={() => onNavigate('exercises')}
          accessibilityRole="button"
          accessibilityLabel="Start a workout. Opens Exercises."
        >
          <View style={styles.bannerText}>
            <Text style={styles.bannerTitle}>You've got this, {data.displayName}.</Text>
            <Text style={styles.bannerSubtitle}>Consistency today. Results tomorrow.</Text>
          </View>
          <View style={styles.bannerButton}>
            <Text style={styles.bannerButtonText}>Let's go</Text>
            <Icon name="arrowRight" size={ICON_SIZE.sm} color={dark.accent} />
          </View>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const CARD_BG = dark.surface;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  centered: { flex: 1, backgroundColor: dark.background, justifyContent: 'center', alignItems: 'center' },
  content: { paddingTop: space.lg, paddingBottom: space.xxl + space.lg, alignItems: 'center' },
  column: { alignSelf: 'center' },

  // Pressed feedback changes colour only, never size, so nothing shifts under a finger.
  pressed: { opacity: 0.86 },

  welcomeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: space.xl },
  avatar: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: MIN_TOUCH / 2,
    backgroundColor: dark.surfaceElevated,
    borderWidth: 1.5,
    borderColor: dark.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: space.md,
  },
  avatarText: { color: dark.accent, fontWeight: '700', fontSize: 16 },
  welcomeTextWrap: { flex: 1 },
  welcomeKicker: { color: dark.textMuted, fontSize: 14, lineHeight: 20 },
  welcomeName: { color: dark.text, fontSize: 24, lineHeight: 30, fontWeight: '800' },

  heroCard: {
    backgroundColor: CARD_BG,
    borderRadius: radius.lg,
    padding: space.lg + space.xs,
    marginBottom: space.xl,
    borderWidth: 1,
    borderColor: dark.border,
    overflow: 'hidden',
    minHeight: 220,
    justifyContent: 'flex-end',
  },
  heroKicker: { color: dark.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, marginBottom: space.sm },
  heroTitle: { color: dark.text, fontSize: 22, lineHeight: 28, fontWeight: '800', marginBottom: space.sm },
  heroSubtitle: { color: dark.textMuted, fontSize: 14, lineHeight: 21, marginBottom: space.md },
  focusChip: {
    backgroundColor: 'rgba(30,30,30,0.9)',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: dark.border,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    marginBottom: space.lg,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  focusChipLabel: { color: dark.textMuted, fontSize: 12, fontWeight: '600' },
  focusChipValue: { color: dark.text, fontSize: 15, fontWeight: '700', marginTop: 2 },
  heroButton: {
    backgroundColor: dark.accent,
    borderRadius: radius.sm,
    minHeight: 52,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  heroButtonText: { color: '#0a0a0a', fontWeight: '800', fontSize: 16 },

  sectionTitle: { color: dark.text, fontSize: 18, lineHeight: 24, fontWeight: '800', marginBottom: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginBottom: space.xl },

  statCard: {
    backgroundColor: CARD_BG,
    borderRadius: radius.md,
    padding: space.lg,
    borderWidth: 1,
    borderColor: dark.border,
    minHeight: 112,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(163,230,53,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
  statLabel: { color: dark.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  statValueRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: space.xs + 2, marginTop: space.xs },
  statValue: { color: dark.text, fontSize: 24, lineHeight: 30, fontWeight: '800' },
  // Words ("Not connected") get a smaller size than numbers so they fit a half-width card.
  statValueText: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  // Nothing to report yet: quieter than a real value, still above the 4.5:1 text minimum.
  statValueEmpty: { color: dark.textMuted },
  statUnit: { color: dark.textMuted, fontSize: 14, fontWeight: '600' },

  tile: {
    backgroundColor: CARD_BG,
    borderRadius: radius.md,
    minHeight: 104,
    paddingVertical: space.lg,
    paddingHorizontal: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderColor: dark.border,
  },
  tileLabel: { color: dark.text, fontSize: 14, fontWeight: '600', textAlign: 'center' },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: dark.surfaceElevated,
    borderRadius: radius.md,
    padding: space.lg,
    borderWidth: 1,
    borderColor: dark.accentDark,
    gap: space.md,
    minHeight: 72,
  },
  bannerText: { flex: 1 },
  bannerTitle: { color: dark.text, fontSize: 15, lineHeight: 21, fontWeight: '700' },
  bannerSubtitle: { color: dark.textMuted, fontSize: 13, lineHeight: 19, marginTop: 2 },
  bannerButton: {
    minHeight: 44,
    paddingHorizontal: space.lg,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: dark.accent,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  bannerButtonText: { color: dark.accent, fontWeight: '800', fontSize: 14 },
});
