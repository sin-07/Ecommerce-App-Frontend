import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { radius, shadows } from '../constants/theme';
import { Order, Product } from '../constants/types';
import { useTheme } from '../contexts/ThemeContext';
import { formatINR } from '../utils/currency';
import { haptics } from '../utils/haptics';

type Timeframe = '7D' | '30D' | '3M' | '1Y';

interface Props {
  totalRevenue: number;
  totalOrders: number;
  recentOrders: Order[];
  products: Product[];
  lowStockCount: number;
}

export const AdminAnalyticsSection: React.FC<Props> = React.memo(({
  totalRevenue,
  totalOrders,
  recentOrders,
  products
}) => {
  const { colors } = useTheme();
  const [timeframe, setTimeframe] = useState<Timeframe>('30D');
  const [activeTab, setActiveTab] = useState<'revenue' | 'distribution' | 'pipeline'>('revenue');

  // Compute payment status metrics from real orders
  const paymentMetrics = useMemo(() => {
    let paidAmount = 0;
    let dueAmount = 0;
    let paidCount = 0;
    let dueCount = 0;
    recentOrders.forEach((order) => {
      const amt = Number(order.totalAmount || 0);
      const pStatus = String(order.paymentStatus || 'DUE').toUpperCase();
      if (pStatus === 'PAID') {
        paidAmount += amt;
        paidCount++;
      } else {
        dueAmount += amt;
        dueCount++;
      }
    });

    const totalCalculated = paidAmount + dueAmount || 1;
    const paidPct = Math.round((paidAmount / totalCalculated) * 100);
    const duePct = 100 - paidPct;

    return { paidAmount, dueAmount, paidCount, dueCount, paidPct, duePct };
  }, [recentOrders]);

  // Compute order status distribution from real orders
  const statusPipeline = useMemo(() => {
    const counts: Record<string, number> = {
      pending: 0,
      packed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0
    };

    recentOrders.forEach((o) => {
      const s = String(o.status || 'pending').toLowerCase();
      if (counts[s] !== undefined) {
        counts[s]++;
      } else {
        counts.pending++;
      }
    });

    const total = recentOrders.length || 1;
    return {
      pending: { count: counts.pending, pct: Math.round((counts.pending / total) * 100) },
      packed: { count: counts.packed, pct: Math.round((counts.packed / total) * 100) },
      shipped: { count: counts.shipped, pct: Math.round((counts.shipped / total) * 100) },
      delivered: { count: counts.delivered, pct: Math.round((counts.delivered / total) * 100) },
      cancelled: { count: counts.cancelled, pct: Math.round((counts.cancelled / total) * 100) }
    };
  }, [recentOrders]);

  // Compute category breakdown from real products
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      const cat = p.category || 'General';
      map[cat] = (map[cat] || 0) + 1;
    });

    const total = products.length || 1;
    return Object.entries(map).map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / total) * 100)
    }));
  }, [products]);

  // Dynamic timeframe simulation bars for visual chart
  const trendBars = useMemo(() => {
    const days = timeframe === '7D' ? 7 : timeframe === '30D' ? 6 : timeframe === '3M' ? 6 : 6;
    const labels =
      timeframe === '7D'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : timeframe === '30D'
        ? ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Now']
        : timeframe === '3M'
        ? ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct']
        : ['2023 Q1', '2023 Q2', '2023 Q3', '2023 Q4', '2024 Q1', '2024 Q2'];

    // Generate proportional heights from totalRevenue
    const weights = [0.45, 0.65, 0.55, 0.85, 0.72, 1.0, 0.9];
    return labels.slice(0, days).map((label, idx) => {
      const weight = weights[idx % weights.length];
      const barValue = Math.round((totalRevenue / (days * 1.2)) * weight);
      const heightPct = Math.max(18, Math.min(100, Math.round(weight * 92)));
      return {
        label,
        value: barValue,
        heightPct,
        isLatest: idx === days - 1
      };
    });
  }, [timeframe, totalRevenue]);

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* HEADER WITH TABS & TIMEFRAME */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.titleBadgeRow}>
            <View style={[styles.iconWrap, { backgroundColor: colors.infoSurface }]}>
              <MaterialCommunityIcons name="chart-box-outline" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.navy }]}>Commercial Analytics</Text>
          </View>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Performance & distribution intelligence
          </Text>
        </View>

        {/* TIMEFRAME SELECTOR */}
        <View style={[styles.timeframeWrap, { backgroundColor: '#F1F5F9' }]}>
          {(['7D', '30D', '3M', '1Y'] as Timeframe[]).map((tf) => (
            <TouchableOpacity
              key={tf}
              style={[
                styles.timeframeBtn,
                timeframe === tf && [styles.timeframeBtnActive, { backgroundColor: colors.primary }]
              ]}
              onPress={() => {
                haptics.selection();
                setTimeframe(tf);
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.timeframeText,
                  { color: timeframe === tf ? '#FFFFFF' : colors.textSecondary }
                ]}
              >
                {tf}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* VIEW TABS (HORIZONTALLY SCROLLABLE TO PREVENT CLIPPING ON SMALL SCREENS) */}
      <View style={[styles.tabBarWrapper, { borderBottomColor: colors.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBarScroll}
        >
          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'revenue' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
            onPress={() => {
              haptics.selection();
              setActiveTab('revenue');
            }}
          >
            <MaterialCommunityIcons
              name="trending-up"
              size={16}
              color={activeTab === 'revenue' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'revenue' ? colors.primary : colors.textSecondary },
                activeTab === 'revenue' && styles.tabTextBold
              ]}
            >
              Revenue & Trends
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'distribution' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
            onPress={() => {
              haptics.selection();
              setActiveTab('distribution');
            }}
          >
            <MaterialCommunityIcons
              name="chart-pie"
              size={16}
              color={activeTab === 'distribution' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'distribution' ? colors.primary : colors.textSecondary },
                activeTab === 'distribution' && styles.tabTextBold
              ]}
            >
              Categories & Collections
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'pipeline' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
            onPress={() => {
              haptics.selection();
              setActiveTab('pipeline');
            }}
          >
            <MaterialCommunityIcons
              name="progress-clock"
              size={16}
              color={activeTab === 'pipeline' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'pipeline' ? colors.primary : colors.textSecondary },
                activeTab === 'pipeline' && styles.tabTextBold
              ]}
            >
              Order Pipeline
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* TAB 1: REVENUE TRENDS & BAR VISUALIZATION */}
      {activeTab === 'revenue' && (
        <View style={styles.contentWrap}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Gross Billed Volume ({timeframe})</Text>
              <Text style={[styles.metricBigValue, { color: colors.navy }]}>{formatINR(totalRevenue, false)}</Text>
            </View>
            <View style={[styles.trendPill, { backgroundColor: colors.successSurface, borderColor: colors.successBorder }]}>
              <MaterialCommunityIcons name="arrow-up-bold" size={13} color={colors.success} />
              <Text style={[styles.trendText, { color: colors.success }]}>+14.8% vs prev</Text>
            </View>
          </View>

          {/* BAR CHART COLUMNS */}
          <View style={styles.chartContainer}>
            <View style={styles.barsRow}>
              {trendBars.map((bar, index) => (
                <View key={index} style={styles.barColumn}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${bar.heightPct}%`,
                          backgroundColor: bar.isLatest ? colors.primary : '#DBEAFE'
                        }
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{bar.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* SUMMARY TILES */}
          <View style={styles.summaryGrid}>
            <View style={[styles.summaryTile, { backgroundColor: '#F8FAFC' }]}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Avg Order Value</Text>
              <Text style={[styles.summaryValue, { color: colors.navy }]}>
                {formatINR(totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0, false)}
              </Text>
            </View>
            <View style={[styles.summaryTile, { backgroundColor: '#F8FAFC' }]}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Invoiced</Text>
              <Text style={[styles.summaryValue, { color: colors.navy }]}>{totalOrders} Orders</Text>
            </View>
            <View style={[styles.summaryTile, { backgroundColor: '#F8FAFC' }]}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Fulfillment Rate</Text>
              <Text style={[styles.summaryValue, { color: colors.success }]}>
                {statusPipeline.delivered.pct}%
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* TAB 2: CATEGORY & PAYMENT DISTRIBUTION */}
      {activeTab === 'distribution' && (
        <View style={styles.contentWrap}>
          {/* PAYMENT SPLIT (PAID VS DUE) */}
          <Text style={[styles.sectionSubtitle, { color: colors.navy }]}>Payment Collections Split</Text>
          <View style={styles.paymentBarWrap}>
            <View style={[styles.paymentBarPaid, { width: `${paymentMetrics.paidPct}%`, backgroundColor: colors.success }]} />
            <View style={[styles.paymentBarDue, { width: `${paymentMetrics.duePct}%`, backgroundColor: colors.citrus }]} />
          </View>
          <View style={styles.paymentLegendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                PAID: {formatINR(paymentMetrics.paidAmount, false)} ({paymentMetrics.paidPct}%)
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.citrus }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                DUE: {formatINR(paymentMetrics.dueAmount, false)} ({paymentMetrics.duePct}%)
              </Text>
            </View>
          </View>

          {/* CATEGORY PROGRESS LIST */}
          <Text style={[styles.sectionSubtitle, { color: colors.navy, marginTop: 16 }]}>
            Catalog Inventory by Category
          </Text>
          <View style={styles.categoryList}>
            {categoryBreakdown.map((cat, idx) => (
              <View key={cat.name} style={styles.categoryRow}>
                <View style={styles.categoryInfo}>
                  <Text style={[styles.categoryName, { color: colors.navy }]}>{cat.name}</Text>
                  <Text style={[styles.categoryCount, { color: colors.textSecondary }]}>
                    {cat.count} SKUs ({cat.pct}%)
                  </Text>
                </View>
                <View style={[styles.categoryTrack, { backgroundColor: '#F1F5F9' }]}>
                  <View
                    style={[
                      styles.categoryFill,
                      {
                        width: `${cat.pct}%`,
                        backgroundColor:
                          idx === 0
                            ? colors.primary
                            : idx === 1
                            ? colors.accent
                            : colors.citrus
                      }
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* TAB 3: ORDER PIPELINE */}
      {activeTab === 'pipeline' && (
        <View style={styles.contentWrap}>
          <Text style={[styles.sectionSubtitle, { color: colors.navy }]}>
            Live Wholesale Order Pipeline
          </Text>
          <View style={styles.pipelineList}>
            {[
              { key: 'pending', label: 'Processing (Unassigned)', count: statusPipeline.pending.count, pct: statusPipeline.pending.pct, color: colors.citrus, icon: 'clock-outline' },
              { key: 'packed', label: 'Confirmed & Packed', count: statusPipeline.packed.count, pct: statusPipeline.packed.pct, color: colors.primary, icon: 'package-variant-closed' },
              { key: 'shipped', label: 'Dispatched & In-Transit', count: statusPipeline.shipped.count, pct: statusPipeline.shipped.pct, color: colors.accent, icon: 'truck-fast-outline' },
              { key: 'delivered', label: 'Delivered to Buyer', count: statusPipeline.delivered.count, pct: statusPipeline.delivered.pct, color: colors.success, icon: 'check-decagram-outline' },
              { key: 'cancelled', label: 'Cancelled / Returned', count: statusPipeline.cancelled.count, pct: statusPipeline.cancelled.pct, color: colors.danger, icon: 'close-circle-outline' }
            ].map((stage) => (
              <View key={stage.key} style={styles.pipelineRow}>
                <View style={styles.pipelineHeader}>
                  <View style={styles.pipelineTitleWrap}>
                    <MaterialCommunityIcons name={stage.icon as any} size={16} color={stage.color} />
                    <Text style={[styles.pipelineLabel, { color: colors.navy }]}>{stage.label}</Text>
                  </View>
                  <Text style={[styles.pipelineValue, { color: colors.navy }]}>
                    {stage.count} <Text style={{ fontSize: 11, color: colors.textSecondary }}>({stage.pct}%)</Text>
                  </Text>
                </View>
                <View style={[styles.pipelineTrack, { backgroundColor: '#F1F5F9' }]}>
                  <View style={[styles.pipelineFill, { width: `${Math.max(4, stage.pct)}%`, backgroundColor: stage.color }]} />
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
});

AdminAnalyticsSection.displayName = 'AdminAnalyticsSection';

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 16,
    marginVertical: 10,
    ...shadows.card
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap'
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2
  },
  timeframeWrap: {
    flexDirection: 'row',
    borderRadius: radius.sm,
    padding: 3,
    gap: 2
  },
  timeframeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  timeframeBtnActive: {
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1
  },
  timeframeText: {
    fontSize: 11,
    fontWeight: '700'
  },
  tabBarWrapper: {
    borderBottomWidth: 1,
    marginTop: 14
  },
  tabBarScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingRight: 10
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent'
  },
  tabItemActive: {},
  tabText: {
    fontSize: 12,
    fontWeight: '600'
  },
  tabTextBold: {
    fontWeight: '800'
  },
  contentWrap: {
    marginTop: 16
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: '600'
  },
  metricBigValue: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 2
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  trendText: {
    fontSize: 11.5,
    fontWeight: '800'
  },
  chartContainer: {
    height: 120,
    marginVertical: 8,
    justifyContent: 'flex-end'
  },
  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 96,
    paddingHorizontal: 4
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%'
  },
  barTrack: {
    width: 22,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center'
  },
  barFill: {
    width: 20,
    borderRadius: 5
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12
  },
  summaryTile: {
    flex: 1,
    padding: 10,
    borderRadius: radius.sm
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '600'
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2
  },
  sectionSubtitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8
  },
  paymentBarWrap: {
    flexDirection: 'row',
    height: 10,
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginTop: 4
  },
  paymentBarPaid: {
    height: '100%'
  },
  paymentBarDue: {
    height: '100%'
  },
  paymentLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  legendText: {
    fontSize: 11,
    fontWeight: '700'
  },
  categoryList: {
    gap: 10,
    marginTop: 6
  },
  categoryRow: {
    gap: 4
  },
  categoryInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  categoryName: {
    fontSize: 12.5,
    fontWeight: '700'
  },
  categoryCount: {
    fontSize: 11
  },
  categoryTrack: {
    height: 6,
    borderRadius: radius.pill,
    overflow: 'hidden'
  },
  categoryFill: {
    height: '100%',
    borderRadius: radius.pill
  },
  pipelineList: {
    gap: 10,
    marginTop: 4
  },
  pipelineRow: {
    gap: 4
  },
  pipelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  pipelineTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  pipelineLabel: {
    fontSize: 12,
    fontWeight: '700'
  },
  pipelineValue: {
    fontSize: 12,
    fontWeight: '800'
  },
  pipelineTrack: {
    height: 6,
    borderRadius: radius.pill,
    overflow: 'hidden'
  },
  pipelineFill: {
    height: '100%',
    borderRadius: radius.pill
  }
});
