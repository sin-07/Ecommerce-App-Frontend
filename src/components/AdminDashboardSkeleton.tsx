import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { radius, shadows } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

export const AdminDashboardSkeleton: React.FC = React.memo(() => {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 650, useNativeDriver: true })
      ])
    );

    loop.start();
    return () => loop.stop();
  }, [opacity]);

  const shimmerColor = colors.skeleton;
  const shimmerLight = colors.skeletonLight;

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      {/* WELCOME SECTION SKELETON */}
      <View style={[styles.welcomeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.welcomeLine1, { backgroundColor: shimmerColor }]} />
        <View style={[styles.welcomeLine2, { backgroundColor: shimmerLight }]} />
        <View style={styles.welcomePillRow}>
          <View style={[styles.pillShimmer, { backgroundColor: shimmerLight }]} />
          <View style={[styles.pillShimmer, { backgroundColor: shimmerLight }]} />
        </View>
      </View>

      {/* 8 KPI METRIC CARDS SKELETON */}
      <View style={styles.statsGrid}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <View key={i} style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.statTop}>
              <View style={[styles.statIcon, { backgroundColor: shimmerColor }]} />
              <View style={[styles.statBadge, { backgroundColor: shimmerLight }]} />
            </View>
            <View style={[styles.statValue, { backgroundColor: shimmerColor }]} />
            <View style={[styles.statLabel, { backgroundColor: shimmerLight }]} />
          </View>
        ))}
      </View>

      {/* QUICK ACTIONS SKELETON */}
      <View style={styles.quickActionsRow}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.actionBtnShimmer, { backgroundColor: shimmerLight, borderColor: colors.border }]} />
        ))}
      </View>

      {/* ANALYTICS CHART SKELETON */}
      <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.chartTitle, { backgroundColor: shimmerColor }]} />
        <View style={[styles.chartBox, { backgroundColor: shimmerLight }]} />
      </View>

      {/* RECENT ORDERS SKELETON */}
      <View style={[styles.recentOrdersSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.chartTitle, { backgroundColor: shimmerColor }]} />
        {[1, 2, 3].map((i) => (
          <View key={i} style={[styles.orderRowShimmer, { borderBottomColor: colors.border }]}>
            <View style={[styles.orderThumb, { backgroundColor: shimmerColor }]} />
            <View style={styles.orderCopy}>
              <View style={[styles.orderTextLg, { backgroundColor: shimmerColor }]} />
              <View style={[styles.orderTextSm, { backgroundColor: shimmerLight }]} />
            </View>
            <View style={[styles.orderBadge, { backgroundColor: shimmerColor }]} />
          </View>
        ))}
      </View>
    </Animated.View>
  );
});

AdminDashboardSkeleton.displayName = 'AdminDashboardSkeleton';

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16
  },
  welcomeCard: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 8,
    ...shadows.card
  },
  welcomeLine1: {
    width: 200,
    height: 20,
    borderRadius: radius.xs
  },
  welcomeLine2: {
    width: 260,
    height: 14,
    borderRadius: radius.xs
  },
  welcomePillRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4
  },
  pillShimmer: {
    width: 100,
    height: 24,
    borderRadius: radius.pill
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10
  },
  statCard: {
    width: '48%',
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    gap: 8,
    ...shadows.card
  },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm
  },
  statBadge: {
    width: 45,
    height: 18,
    borderRadius: radius.pill
  },
  statValue: {
    width: '70%',
    height: 20,
    borderRadius: radius.xs,
    marginTop: 2
  },
  statLabel: {
    width: '90%',
    height: 12,
    borderRadius: radius.xs
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 8
  },
  actionBtnShimmer: {
    flex: 1,
    height: 64,
    borderRadius: radius.md,
    borderWidth: 1
  },
  chartCard: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 12,
    ...shadows.card
  },
  chartTitle: {
    width: 160,
    height: 16,
    borderRadius: radius.xs
  },
  chartBox: {
    width: '100%',
    height: 120,
    borderRadius: radius.md
  },
  recentOrdersSection: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 12,
    ...shadows.card
  },
  orderRowShimmer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10
  },
  orderThumb: {
    width: 36,
    height: 36,
    borderRadius: radius.sm
  },
  orderCopy: {
    flex: 1,
    gap: 6
  },
  orderTextLg: {
    width: '75%',
    height: 12,
    borderRadius: radius.xs
  },
  orderTextSm: {
    width: '45%',
    height: 10,
    borderRadius: radius.xs
  },
  orderBadge: {
    width: 60,
    height: 22,
    borderRadius: radius.pill
  }
});
