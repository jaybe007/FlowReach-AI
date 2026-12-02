import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import { OfflineBanner } from '../components/OfflineBanner';
import { mobileApi } from '../services/api.service';
import { syncEngine } from '../services/sync.service';
import { MobileDashboardSummaryDto } from '@flowreach/shared';

interface Props {
  navigation: {
    navigate: (route: string, params?: any) => void;
  };
}

export const DashboardScreen: React.FC<Props> = ({ navigation }) => {
  const [summary, setSummary] = useState<MobileDashboardSummaryDto | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const loadData = async () => {
    try {
      const data = await mobileApi.get<MobileDashboardSummaryDto>('/mobile/dashboard/summary');
      setSummary(data);
      setIsOffline(false);
    } catch {
      setIsOffline(true);
      // Fallback offline mock summary
      setSummary({
        activeOrgId: 'org_primary',
        activeOrgName: 'Cloud Current Global',
        userRole: 'Enterprise Owner',
        unreadNotificationsCount: 3,
        pendingApprovalsCount: 2,
        totalLeadsCount: 1420,
        activeOpportunitiesValue: 2450000,
        openConversationsCount: 18,
        recentNotifications: [],
        quickActions: [],
        offlineSyncStatus: {
          pendingDraftsCount: syncEngine.getPendingCount(),
        },
      });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleSyncNow = async () => {
    try {
      await syncEngine.syncNow();
      await loadData();
    } catch (err) {
      console.warn('Sync failed:', err);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Executive Control"
        subtitle={summary?.activeOrgName || 'FlowReach Enterprise'}
        rightActionText="Notifications"
        onRightAction={() => navigation.navigate('Notifications')}
      />

      <OfflineBanner
        isOffline={isOffline}
        pendingDraftsCount={syncEngine.getPendingCount()}
        onSyncPress={handleSyncNow}
      />

      <ScrollView
        style={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#818cf8" />
        }
      >
        {/* Metric Grid */}
        <View style={styles.grid}>
          <Card style={styles.metricCard}>
            <Text style={styles.metricLabel}>Pipeline Value</Text>
            <Text style={styles.metricValue}>
              ${((summary?.activeOpportunitiesValue || 0) / 1000).toFixed(0)}k
            </Text>
            <Badge label="Active Deals" variant="primary" />
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.metricLabel}>Pending Approvals</Text>
            <Text style={[styles.metricValue, { color: '#f59e0b' }]}>
              {summary?.pendingApprovalsCount || 0}
            </Text>
            <Badge label="Action Required" variant="warning" />
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.metricLabel}>Enterprise Leads</Text>
            <Text style={styles.metricValue}>{summary?.totalLeadsCount || 0}</Text>
            <Badge label="CRM Synced" variant="success" />
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.metricLabel}>Open Threads</Text>
            <Text style={styles.metricValue}>{summary?.openConversationsCount || 0}</Text>
            <Badge label="Multichannel" variant="neutral" />
          </Card>
        </View>

        {/* Pending Approvals Callout Banner */}
        {(summary?.pendingApprovalsCount || 0) > 0 && (
          <TouchableOpacity
            style={styles.alertBanner}
            onPress={() => navigation.navigate('ApprovalCenter')}
          >
            <View>
              <Text style={styles.alertTitle}>Autonomous Agent Proposals Ready</Text>
              <Text style={styles.alertSubtitle}>
                {summary?.pendingApprovalsCount} high-impact operations awaiting your review
              </Text>
            </View>
            <Text style={styles.alertAction}>Review →</Text>
          </TouchableOpacity>
        )}

        {/* Quick Navigation Shortcuts */}
        <Text style={styles.sectionTitle}>Operational Modules</Text>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('CrmLeads')}
          >
            <Text style={styles.actionBtnText}>CRM Leads</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('SalesPipeline')}
          >
            <Text style={styles.actionBtnText}>Sales Pipeline</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('AiAgents')}
          >
            <Text style={styles.actionBtnText}>AI Agents</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('UnifiedInbox')}
          >
            <Text style={styles.actionBtnText}>Omnichannel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: '#818cf8', backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}
            onPress={() => navigation.navigate('MarketingCommand')}
          >
            <Text style={[styles.actionBtnText, { color: '#a5b4fc', fontWeight: 'bold' }]}>
              Marketing (P20)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: '#38bdf8', backgroundColor: 'rgba(56, 189, 248, 0.15)' }]}
            onPress={() => navigation.navigate('WorkflowDashboard')}
          >
            <Text style={[styles.actionBtnText, { color: '#38bdf8', fontWeight: 'bold' }]}>
              Workflows (P21)
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Notifications Feed */}
        <Text style={styles.sectionTitle}>Recent Notifications</Text>
        {summary?.recentNotifications && summary.recentNotifications.length > 0 ? (
          summary.recentNotifications.map((notif) => (
            <Card key={notif.id} style={styles.notifCard}>
              <View style={styles.notifHeader}>
                <Badge label={notif.category} variant={notif.category === 'approvals' ? 'warning' : 'primary'} />
                <Text style={styles.notifDate}>Just now</Text>
              </View>
              <Text style={styles.notifTitle}>{notif.title}</Text>
              <Text style={styles.notifBody}>{notif.body}</Text>
            </Card>
          ))
        ) : (
          <Card>
            <Text style={styles.emptyText}>All systems normal. No critical alerts.</Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  scroll: {
    padding: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metricCard: {
    width: '48%',
    padding: 14,
  },
  metricLabel: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  metricValue: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },
  alertBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 12,
  },
  alertTitle: {
    color: '#fbbf24',
    fontSize: 14,
    fontWeight: '700',
  },
  alertSubtitle: {
    color: '#d1d5db',
    fontSize: 12,
    marginTop: 2,
  },
  alertAction: {
    color: '#fbbf24',
    fontWeight: '700',
    fontSize: 13,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  actionBtn: {
    backgroundColor: '#1f2937',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  actionBtnText: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
  },
  notifCard: {
    marginBottom: 10,
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  notifDate: {
    color: '#64748b',
    fontSize: 11,
  },
  notifTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  notifBody: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
  },
});
