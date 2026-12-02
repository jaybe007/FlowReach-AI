// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW DASHBOARD SCREEN
// Phase 21, Stage 12: High-Level Mobile Telemetry, Urgent Approvals & Quick Actions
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
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import { OfflineBanner } from '../components/OfflineBanner';
import {
  mobileWorkflowService,
  IMobileWorkflowStats,
  IMobileExecutionItem,
} from '../services/workflow.service';

interface WorkflowDashboardScreenProps {
  navigation?: any;
}

export const WorkflowDashboardScreen: React.FC<WorkflowDashboardScreenProps> = ({
  navigation,
}) => {
  const [stats, setStats] = useState<IMobileWorkflowStats | null>(null);
  const [recentRuns, setRecentRuns] = useState<IMobileExecutionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDashboard = async () => {
    try {
      const [statsData, runsData] = await Promise.all([
        mobileWorkflowService.getStats(),
        mobileWorkflowService.listExecutions(),
      ]);
      setStats(statsData);
      setRecentRuns(runsData.slice(0, 4));
    } catch (err) {
      console.warn('[WorkflowDashboard] Error loading data:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const onRefresh = () => {
    setIsRefreshing(true);
    loadDashboard();
  };

  return (
    <View style={styles.container}>
      <Header
        title="Workflow Command"
        subtitle="Phase 21 • Enterprise Orchestration"
        rightAction={{
          label: 'AI Studio',
          onPress: () => navigation?.navigate('AiWorkflow'),
        }}
      />
      <OfflineBanner />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#818cf8"
          />
        }
      >
        {/* Urgent Approval Alert Banner (if pending) */}
        {stats && stats.pendingApprovals > 0 && (
          <TouchableOpacity
            style={styles.urgentBanner}
            onPress={() => navigation?.navigate('ApprovalCenter')}
            activeOpacity={0.85}
          >
            <View style={styles.bannerHeader}>
              <Text style={styles.bannerIcon}>⚠️</Text>
              <View style={styles.bannerTextContainer}>
                <Text style={styles.bannerTitle}>
                  {stats.pendingApprovals} Pending Human Approvals Required
                </Text>
                <Text style={styles.bannerSubtitle}>
                  {stats.slaBreaches > 0
                    ? `🚨 ${stats.slaBreaches} SLA breach detected! Tap to resolve.`
                    : 'Review and authorize pending workflow steps.'}
                </Text>
              </View>
            </View>
            <Text style={styles.bannerAction}>Open Inbox →</Text>
          </TouchableOpacity>
        )}

        {/* High-Level Telemetry Cards */}
        <Text style={styles.sectionHeader}>Operational Telemetry</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total Workflows</Text>
            <Text style={styles.statValue}>{stats?.totalWorkflows ?? 8}</Text>
            <Text style={styles.statSub}>
              {stats?.publishedWorkflows ?? 5} active • {stats?.draftWorkflows ?? 3} drafts
            </Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Running Now</Text>
            <Text style={[styles.statValue, { color: '#38bdf8' }]}>
              {stats?.runningExecutions ?? 3}
            </Text>
            <Text style={styles.statSub}>Active worker leases</Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Success Rate</Text>
            <Text style={[styles.statValue, { color: '#34d399' }]}>
              {stats?.successRate ?? 95.0}%
            </Text>
            <Text style={styles.statSub}>
              {stats?.failedExecutions ?? 26} failed total
            </Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Avg Duration</Text>
            <Text style={[styles.statValue, { color: '#a78bfa' }]}>
              {stats?.avgDurationMs ? `${(stats.avgDurationMs / 1000).toFixed(2)}s` : '1.42s'}
            </Text>
            <Text style={styles.statSub}>Cluster step latency</Text>
          </View>
        </View>

        {/* Quick Hub Navigation Cards */}
        <Text style={styles.sectionHeader}>Workflow Hub Modules</Text>
        <View style={styles.hubGrid}>
          <TouchableOpacity
            style={styles.hubCard}
            onPress={() => navigation?.navigate('WorkflowCatalog')}
          >
            <Text style={styles.hubIcon}>🔄</Text>
            <Text style={styles.hubTitle}>Workflow Catalog</Text>
            <Text style={styles.hubDesc}>Browse & inspect enterprise workflows</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.hubCard}
            onPress={() => navigation?.navigate('ApprovalCenter')}
          >
            <Text style={styles.hubIcon}>✓</Text>
            <Text style={styles.hubTitle}>Approval Inbox</Text>
            <Text style={styles.hubDesc}>HITL decisions & SLA countdowns</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.hubCard}
            onPress={() => navigation?.navigate('WorkflowExecutionMonitor')}
          >
            <Text style={styles.hubIcon}>⚡</Text>
            <Text style={styles.hubTitle}>Execution Monitor</Text>
            <Text style={styles.hubDesc}>Live worker traces, logs & retries</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.hubCard}
            onPress={() => navigation?.navigate('AiWorkflow')}
          >
            <Text style={styles.hubIcon}>🧠</Text>
            <Text style={styles.hubTitle}>AI Workflow Studio</Text>
            <Text style={styles.hubDesc}>Natural-language DAG synthesis</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.hubCard}
            onPress={() => navigation?.navigate('WorkflowMarketplace')}
          >
            <Text style={styles.hubIcon}>🛒</Text>
            <Text style={styles.hubTitle}>Marketplace</Text>
            <Text style={styles.hubDesc}>Browse & import community blueprints</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.hubCard}
            onPress={() => navigation?.navigate('WorkflowTemplates')}
          >
            <Text style={styles.hubIcon}>📋</Text>
            <Text style={styles.hubTitle}>Domain Blueprints</Text>
            <Text style={styles.hubDesc}>Instant sales, finance & IT templates</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.hubCard}
            onPress={() => navigation?.navigate('WorkflowAnalytics')}
          >
            <Text style={styles.hubIcon}>📊</Text>
            <Text style={styles.hubTitle}>SLA Analytics</Text>
            <Text style={styles.hubDesc}>Throughput, MTTE & compliance</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Execution Runs */}
        <View style={styles.recentHeader}>
          <Text style={styles.sectionHeader}>Recent Executions</Text>
          <TouchableOpacity
            onPress={() => navigation?.navigate('WorkflowExecutionMonitor')}
          >
            <Text style={styles.viewAllText}>View All →</Text>
          </TouchableOpacity>
        </View>

        {recentRuns.map((run) => (
          <TouchableOpacity
            key={run.id}
            style={styles.runCard}
            onPress={() =>
              navigation?.navigate('WorkflowExecutionDetail', {
                executionId: run.id,
              })
            }
          >
            <View style={styles.runHeader}>
              <Text style={styles.runId}>{run.id}</Text>
              <Badge
                text={run.status.toUpperCase()}
                color={
                  run.status === 'completed'
                    ? 'green'
                    : run.status === 'failed'
                    ? 'red'
                    : run.status === 'waiting'
                    ? 'yellow'
                    : 'blue'
                }
              />
            </View>
            <Text style={styles.runName}>{run.workflowName}</Text>
            <View style={styles.runFooter}>
              <Text style={styles.runMeta}>Trigger: {run.triggerType}</Text>
              <Text style={styles.runMeta}>
                {run.durationMs
                  ? `${(run.durationMs / 1000).toFixed(2)}s`
                  : 'processing'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  urgentBanner: {
    backgroundColor: '#451a03',
    borderColor: '#b45309',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  bannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerIcon: {
    fontSize: 22,
  },
  bannerTextContainer: {
    flex: 1,
  },
  bannerTitle: {
    color: '#fef3c7',
    fontSize: 13,
    fontWeight: '700',
  },
  bannerSubtitle: {
    color: '#fde68a',
    fontSize: 11,
    marginTop: 2,
  },
  bannerAction: {
    color: '#fbbf24',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'right',
  },
  sectionHeader: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  statBox: {
    width: '48%',
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  statLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '600',
  },
  statValue: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    marginVertical: 4,
  },
  statSub: {
    color: '#64748b',
    fontSize: 10,
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  hubCard: {
    width: '48%',
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  hubIcon: {
    fontSize: 20,
    marginBottom: 6,
  },
  hubTitle: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
  },
  hubDesc: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 2,
    lineHeight: 13,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  viewAllText: {
    color: '#818cf8',
    fontSize: 11,
    fontWeight: '600',
  },
  runCard: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  runHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  runId: {
    color: '#94a3b8',
    fontFamily: 'monospace',
    fontSize: 10,
  },
  runName: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '600',
  },
  runFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  runMeta: {
    color: '#64748b',
    fontSize: 10,
  },
});
