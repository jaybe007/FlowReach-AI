// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW ANALYTICS SCREEN
// Phase 21, Stage 12: Cluster Volumes, Success Rates, MTTE Latency & SLA
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Header } from '../components/Header';
import { OfflineBanner } from '../components/OfflineBanner';
import {
  mobileWorkflowService,
  IMobileAnalyticsData,
} from '../services/workflow.service';

interface WorkflowAnalyticsScreenProps {
  navigation?: any;
}

export const WorkflowAnalyticsScreen: React.FC<WorkflowAnalyticsScreenProps> = ({
  navigation,
}) => {
  const [analytics, setAnalytics] = useState<IMobileAnalyticsData | null>(null);
  const [timeframe, setTimeframe] = useState<string>('7d');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadAnalytics();
  }, [timeframe]);

  const loadAnalytics = async () => {
    try {
      const data = await mobileWorkflowService.getAnalytics(timeframe);
      setAnalytics(data);
    } catch (err) {
      console.warn('[WorkflowAnalytics] Load error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadAnalytics();
  };

  if (isLoading || !analytics) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#818cf8" />
        <Text style={styles.loadingText}>Calculating workflow cluster metrics...</Text>
      </View>
    );
  }

  // Find max daily volume for proportional bar rendering
  const maxDayVal = Math.max(...analytics.dailyExecutions.map((d) => d.total), 1);

  return (
    <View style={styles.container}>
      <Header
        title="Workflow Analytics"
        subtitle="Performance & SLA Metrics"
        showBack
        onBack={() => navigation?.goBack?.() || navigation?.navigate('WorkflowDashboard')}
        rightAction={{
          label: 'Catalog',
          onPress: () => navigation?.navigate('WorkflowCatalog'),
        }}
      />
      <OfflineBanner />

      {/* Timeframe Selector Bar */}
      <View style={styles.timeframeBar}>
        {['24h', '7d', '30d', '90d'].map((tf) => (
          <TouchableOpacity
            key={tf}
            style={[styles.tfChip, timeframe === tf && styles.tfChipActive]}
            onPress={() => setTimeframe(tf)}
          >
            <Text style={[styles.tfChipText, timeframe === tf && styles.tfChipTextActive]}>
              {tf.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollList}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#818cf8"
          />
        }
      >
        {/* KPI Grid */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Total Executions</Text>
            <Text style={styles.kpiValue}>{analytics.totalExecutions}</Text>
            <Text style={styles.kpiSub}>Cluster volume</Text>
          </View>

          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Success Rate</Text>
            <Text style={[styles.kpiValue, { color: '#34d399' }]}>
              {analytics.successRate}%
            </Text>
            <Text style={styles.kpiSub}>Pass percentage</Text>
          </View>

          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>MTTE Latency</Text>
            <Text style={[styles.kpiValue, { color: '#38bdf8' }]}>
              {(analytics.meanTimeToExecutionMs / 1000).toFixed(2)}s
            </Text>
            <Text style={styles.kpiSub}>Avg step time</Text>
          </View>

          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>SLA Compliance</Text>
            <Text style={[styles.kpiValue, { color: '#a78bfa' }]}>
              {analytics.slaCompliancePercent}%
            </Text>
            <Text style={styles.kpiSub}>Target met</Text>
          </View>
        </View>

        {/* Daily Execution Volume Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Execution Volume & Failures</Text>
          <Text style={styles.chartSubtitle}>Daily trend over active window</Text>

          <View style={styles.barsContainer}>
            {analytics.dailyExecutions.map((day, idx) => {
              const heightPct = Math.round((day.total / maxDayVal) * 100);
              const failHeightPct = Math.round((day.failed / maxDayVal) * 100);

              return (
                <View key={idx} style={styles.barColumn}>
                  <Text style={styles.barTopVal}>{day.total}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFillTotal, { height: `${heightPct}%` }]}>
                      {day.failed > 0 && (
                        <View style={[styles.barFillFail, { height: `${failHeightPct}%` }]} />
                      )}
                    </View>
                  </View>
                  <Text style={styles.dayLabel}>{day.date}</Text>
                </View>
              );
            })}
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendSquare, { backgroundColor: '#4f46e5' }]} />
              <Text style={styles.legendText}>Successful Runs</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendSquare, { backgroundColor: '#ef4444' }]} />
              <Text style={styles.legendText}>Failures</Text>
            </View>
          </View>
        </View>

        {/* Status Breakdown Section */}
        <View style={styles.breakdownCard}>
          <Text style={styles.chartTitle}>Cluster Status Breakdown</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusCol}>
              <Text style={styles.statusLabel}>Completed</Text>
              <Text style={[styles.statusNum, { color: '#34d399' }]}>
                {analytics.statusBreakdown.completed || 0}
              </Text>
            </View>
            <View style={styles.statusCol}>
              <Text style={styles.statusLabel}>Failed</Text>
              <Text style={[styles.statusNum, { color: '#ef4444' }]}>
                {analytics.statusBreakdown.failed || 0}
              </Text>
            </View>
            <View style={styles.statusCol}>
              <Text style={styles.statusLabel}>Waiting</Text>
              <Text style={[styles.statusNum, { color: '#fbbf24' }]}>
                {analytics.statusBreakdown.waiting || 0}
              </Text>
            </View>
            <View style={styles.statusCol}>
              <Text style={styles.statusLabel}>Running</Text>
              <Text style={[styles.statusNum, { color: '#38bdf8' }]}>
                {analytics.statusBreakdown.running || 0}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#030712',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#818cf8',
    fontSize: 13,
    marginTop: 10,
    fontWeight: '500',
  },
  timeframeBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0b0f19',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  tfChip: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#1e293b',
    marginRight: 8,
  },
  tfChipActive: {
    backgroundColor: '#4f46e5',
  },
  tfChipText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  tfChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  scrollList: {
    padding: 16,
    paddingBottom: 40,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  kpiBox: {
    width: '48%',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 14,
  },
  kpiLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  kpiValue: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    marginVertical: 4,
  },
  kpiSub: {
    color: '#94a3b8',
    fontSize: 11,
  },
  chartCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '700',
  },
  chartSubtitle: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
    marginBottom: 16,
  },
  barsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 140,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
  },
  barTopVal: {
    color: '#64748b',
    fontSize: 9,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  barTrack: {
    width: 14,
    height: 100,
    backgroundColor: '#1e293b',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFillTotal: {
    backgroundColor: '#4f46e5',
    width: '100%',
    borderRadius: 4,
    justifyContent: 'flex-start',
  },
  barFillFail: {
    backgroundColor: '#ef4444',
    width: '100%',
  },
  dayLabel: {
    color: '#94a3b8',
    fontSize: 10,
    marginTop: 6,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendSquare: {
    width: 10,
    height: 10,
    borderRadius: 2,
    marginRight: 6,
  },
  legendText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  breakdownCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  statusCol: {
    alignItems: 'center',
    flex: 1,
  },
  statusLabel: {
    color: '#64748b',
    fontSize: 11,
    marginBottom: 4,
  },
  statusNum: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
});