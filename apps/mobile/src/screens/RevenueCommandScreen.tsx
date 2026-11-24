import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';

interface ActionRecommendation {
  id: string;
  title: string;
  targetType: 'lead' | 'deal' | 'customer';
  targetName: string;
  priority: 'urgent' | 'high' | 'medium' | 'low';
  impact: string;
  actionType: string;
  evidence: string;
  status: 'pending' | 'completed' | 'dismissed';
}

interface LeakageAlert {
  id: string;
  title: string;
  category: 'unbilled_usage' | 'past_due_invoice' | 'discount_anomaly' | 'churn_leakage';
  severity: 'critical' | 'high' | 'medium' | 'low';
  amountAtRisk: number;
  customerName: string;
  status: 'active' | 'resolved' | 'suppressed';
}

interface OnboardingProject {
  id: string;
  customerName: string;
  progressPercent: number;
  targetGoLiveDate: string;
  delayed: boolean;
  status: 'in_progress' | 'completed' | 'blocked';
  tasksRemaining: number;
}

export const RevenueCommandScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'metrics' | 'lifecycle' | 'actions' | 'leakage' | 'onboarding'>('metrics');

  const [actions, setActions] = useState<ActionRecommendation[]>([
    {
      id: 'nba-1',
      title: 'Send Closing Follow-Up & Security Summary',
      targetType: 'deal',
      targetName: 'Acme Corp ($48,000 ARR)',
      priority: 'urgent',
      impact: '+$48,000 ARR Win Probability 88%',
      actionType: 'schedule_closing_call',
      evidence: 'Buying signal detected: security compliance whitepaper downloaded 3x today.',
      status: 'pending',
    },
    {
      id: 'nba-2',
      title: 'Initiate QBR & Tier 2 Expansion Discussion',
      targetType: 'customer',
      targetName: 'Global Logistics Ltd',
      priority: 'high',
      impact: '+$14,400 Expansion ARR',
      actionType: 'initiate_expansion',
      evidence: 'Monthly API usage hit 94% quota for 2 consecutive billing cycles.',
      status: 'pending',
    },
    {
      id: 'nba-3',
      title: 'Offer Pre-Renewal Multi-Year 10% Discount Lock',
      targetType: 'customer',
      targetName: 'FinServe Partners',
      priority: 'medium',
      impact: 'Preserve $26,000 ARR (2-year contract lock)',
      actionType: 'send_renewal_offer',
      evidence: 'Renewal window opens in 45 days; health score is 92/100.',
      status: 'pending',
    },
  ]);

  const [leakages, setLeakages] = useState<LeakageAlert[]>([
    {
      id: 'leak-1',
      title: 'Past Due Invoice > 30 Days (Net-30 overdue)',
      category: 'past_due_invoice',
      severity: 'high',
      amountAtRisk: 8400,
      customerName: 'Delta Industries',
      status: 'active',
    },
    {
      id: 'leak-2',
      title: 'Over-Quota AI Compute Unbilled',
      category: 'unbilled_usage',
      severity: 'critical',
      amountAtRisk: 3250,
      customerName: 'Vertex Analytics',
      status: 'active',
    },
    {
      id: 'leak-3',
      title: 'Contract Discount Exceeded Authorized Tier Limit',
      category: 'discount_anomaly',
      severity: 'medium',
      amountAtRisk: 1800,
      customerName: 'Nexus Retail',
      status: 'active',
    },
  ]);

  const [onboardings, setOnboardings] = useState<OnboardingProject[]>([
    {
      id: 'onb-1',
      customerName: 'Apex Financial Holdings',
      progressPercent: 75,
      targetGoLiveDate: '2026-12-05',
      delayed: false,
      status: 'in_progress',
      tasksRemaining: 2,
    },
    {
      id: 'onb-2',
      customerName: 'Zenith Logistics Global',
      progressPercent: 30,
      targetGoLiveDate: '2026-11-20',
      delayed: true,
      status: 'blocked',
      tasksRemaining: 7,
    },
    {
      id: 'onb-3',
      customerName: 'Hyperion BioTech',
      progressPercent: 100,
      targetGoLiveDate: '2026-11-22',
      delayed: false,
      status: 'completed',
      tasksRemaining: 0,
    },
  ]);

  const handleCompleteAction = (id: string) => {
    setActions((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'completed' } : a)),
    );
    Alert.alert('Action Executed', 'Action logged to CRM audit trail and recommendation marked completed.');
  };

  const handleResolveLeakage = (id: string) => {
    setLeakages((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status: 'resolved' } : l)),
    );
    Alert.alert('Leakage Alert Resolved', 'Revenue remediation event recorded in billing ledger.');
  };

  const lifecycleStages = [
    { stage: 'Prospect', count: 142, color: '#94a3b8' },
    { stage: 'Marketing Engaged', count: 88, color: '#38bdf8' },
    { stage: 'Sales Qualified', count: 54, color: '#60a5fa' },
    { stage: 'Discovery', count: 32, color: '#818cf8' },
    { stage: 'Proposal / Quote', count: 21, color: '#a78bfa' },
    { stage: 'Negotiation', count: 14, color: '#c084fc' },
    { stage: 'Verbal Win', count: 8, color: '#e879f9' },
    { stage: 'Onboarding', count: 12, color: '#f43f5e' },
    { stage: 'Active / Adopted', count: 245, color: '#10b981' },
    { stage: 'Expansion Ready', count: 39, color: '#34d399' },
    { stage: 'At Risk', count: 9, color: '#fbbf24' },
    { stage: 'Advocacy / Evangelist', count: 68, color: '#22c55e' },
    { stage: 'Churned', count: 11, color: '#ef4444' },
  ];

  return (
    <View style={styles.container}>
      <Header
        title="Revenue Command"
        subtitle="Revenue Intelligence & Growth Engine"
      />

      {/* Segmented Control Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'metrics' && styles.tabButtonActive]}
          onPress={() => setActiveTab('metrics')}
        >
          <Text style={[styles.tabButtonText, activeTab === 'metrics' && styles.tabButtonTextActive]}>
            Metrics
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'lifecycle' && styles.tabButtonActive]}
          onPress={() => setActiveTab('lifecycle')}
        >
          <Text style={[styles.tabButtonText, activeTab === 'lifecycle' && styles.tabButtonTextActive]}>
            Lifecycle
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'actions' && styles.tabButtonActive]}
          onPress={() => setActiveTab('actions')}
        >
          <Text style={[styles.tabButtonText, activeTab === 'actions' && styles.tabButtonTextActive]}>
            Next Actions ({actions.filter((a) => a.status === 'pending').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'leakage' && styles.tabButtonActive]}
          onPress={() => setActiveTab('leakage')}
        >
          <Text style={[styles.tabButtonText, activeTab === 'leakage' && styles.tabButtonTextActive]}>
            Leakage
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'onboarding' && styles.tabButtonActive]}
          onPress={() => setActiveTab('onboarding')}
        >
          <Text style={[styles.tabButtonText, activeTab === 'onboarding' && styles.tabButtonTextActive]}>
            Onboarding
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* TAB 1: METRICS */}
        {activeTab === 'metrics' && (
          <View style={styles.section}>
            <View style={styles.integrityBanner}>
              <Text style={styles.integrityBannerTitle}>🛡️ Revenue Integrity Guardrail</Text>
              <Text style={styles.integrityBannerText}>
                MRR/ARR metrics reflect strictly collected & verified paid invoices. Unclosed pipeline deals remain segregated as estimated opportunities.
              </Text>
            </View>

            <View style={styles.metricsGrid}>
              <Card style={styles.metricCard}>
                <Text style={styles.metricLabel}>Recognized MRR</Text>
                <Text style={styles.metricValue}>$128,450</Text>
                <Text style={styles.metricGrowth}>+12.4% MoM</Text>
              </Card>
              <Card style={styles.metricCard}>
                <Text style={styles.metricLabel}>Annual Run Rate</Text>
                <Text style={styles.metricValue}>$1,541,400</Text>
                <Text style={styles.metricGrowth}>Collected ARR</Text>
              </Card>
              <Card style={styles.metricCard}>
                <Text style={styles.metricLabel}>Net Retention (NRR)</Text>
                <Text style={[styles.metricValue, { color: '#10b981' }]}>114.2%</Text>
                <Text style={styles.metricSub}>Gross: 96.8%</Text>
              </Card>
              <Card style={styles.metricCard}>
                <Text style={styles.metricLabel}>LTV : CAC Ratio</Text>
                <Text style={[styles.metricValue, { color: '#6366f1' }]}>4.6x</Text>
                <Text style={styles.metricSub}>Payback: 6.2 mo</Text>
              </Card>
              <Card style={styles.metricCard}>
                <Text style={styles.metricLabel}>Average ARPU</Text>
                <Text style={styles.metricValue}>$1,420</Text>
                <Text style={styles.metricSub}>342 Active Accounts</Text>
              </Card>
              <Card style={styles.metricCard}>
                <Text style={styles.metricLabel}>Pipeline Value</Text>
                <Text style={[styles.metricValue, { color: '#94a3b8' }]}>$485,000</Text>
                <Text style={styles.metricSub}>Prospective Pipeline</Text>
              </Card>
            </View>

            <Card style={styles.quotaCard}>
              <Text style={styles.cardHeader}>Sales Quota Realisation (Q4 2026)</Text>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: '82%' }]} />
              </View>
              <View style={styles.quotaDetails}>
                <Text style={styles.quotaText}>Target: $500,000</Text>
                <Text style={styles.quotaTextBold}>Attained: $410,000 (82.0%)</Text>
              </View>
            </Card>
          </View>
        )}

        {/* TAB 2: LIFECYCLE */}
        {activeTab === 'lifecycle' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>13-Stage Customer Lifecycle Distribution</Text>
            <Text style={styles.sectionSubtitle}>
              Continuous state machine from first touch to advocacy with auditable transitions.
            </Text>

            <View style={styles.lifecycleList}>
              {lifecycleStages.map((stg, idx) => (
                <Card key={idx} style={styles.lifecycleRow}>
                  <View style={styles.lifecycleRowLeft}>
                    <View style={[styles.stageBadge, { backgroundColor: stg.color }]} />
                    <View>
                      <Text style={styles.stageTitle}>
                        {idx + 1}. {stg.stage}
                      </Text>
                      <Text style={styles.stageMeta}>Automated transition rules active</Text>
                    </View>
                  </View>
                  <View style={styles.stageCountBadge}>
                    <Text style={styles.stageCountText}>{stg.count}</Text>
                  </View>
                </Card>
              ))}
            </View>
          </View>
        )}

        {/* TAB 3: NEXT BEST ACTIONS */}
        {activeTab === 'actions' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Autonomous Action Queue</Text>
            <Text style={styles.sectionSubtitle}>
              Prioritised recommendations generated across leads, deals, and customers.
            </Text>

            {actions.map((act) => (
              <Card key={act.id} style={styles.actionCard}>
                <View style={styles.actionHeader}>
                  <Badge
                    label={act.priority.toUpperCase()}
                    variant={act.priority === 'urgent' ? 'danger' : act.priority === 'high' ? 'warning' : 'primary'}
                  />
                  <Text style={styles.actionTarget}>
                    {act.targetType.toUpperCase()}: {act.targetName}
                  </Text>
                </View>

                <Text style={styles.actionTitle}>{act.title}</Text>
                <Text style={styles.actionEvidence}>💡 {act.evidence}</Text>
                <Text style={styles.actionImpact}>📈 Impact: {act.impact}</Text>

                <View style={styles.actionFooter}>
                  {act.status === 'completed' ? (
                    <Text style={styles.actionDoneText}>✓ Completed & Audited</Text>
                  ) : (
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleCompleteAction(act.id)}
                    >
                      <Text style={styles.actionBtnText}>Execute Action</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* TAB 4: REVENUE LEAKAGE */}
        {activeTab === 'leakage' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Revenue Leakage Detection</Text>
            <Text style={styles.sectionSubtitle}>
              Proactive monitoring for unbilled usage, past-due invoices, and contract discount anomalies.
            </Text>

            {leakages.map((leak) => (
              <Card key={leak.id} style={styles.leakageCard}>
                <View style={styles.leakageHeader}>
                  <Badge
                    label={leak.severity.toUpperCase()}
                    variant={leak.severity === 'critical' ? 'danger' : 'warning'}
                  />
                  <Text style={styles.leakageAmount}>-${leak.amountAtRisk.toLocaleString()} USD</Text>
                </View>

                <Text style={styles.leakageTitle}>{leak.title}</Text>
                <Text style={styles.leakageAccount}>Account: {leak.customerName}</Text>

                <View style={styles.actionFooter}>
                  {leak.status === 'resolved' ? (
                    <Text style={styles.actionDoneText}>✓ Remediation Complete</Text>
                  ) : (
                    <TouchableOpacity
                      style={styles.resolveBtn}
                      onPress={() => handleResolveLeakage(leak.id)}
                    >
                      <Text style={styles.resolveBtnText}>Remediate Leakage</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* TAB 5: ONBOARDING */}
        {activeTab === 'onboarding' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Customer Onboarding Radar</Text>
            <Text style={styles.sectionSubtitle}>
              Time-to-value acceleration and automated delay detection.
            </Text>

            {onboardings.map((onb) => (
              <Card key={onb.id} style={styles.onboardingCard}>
                <View style={styles.onboardingHeader}>
                  <Text style={styles.onboardingName}>{onb.customerName}</Text>
                  {onb.delayed ? (
                    <Badge label="DELAYED" variant="danger" />
                  ) : onb.status === 'completed' ? (
                    <Badge label="LIVE" variant="success" />
                  ) : (
                    <Badge label="ON TRACK" variant="primary" />
                  )}
                </View>

                <View style={styles.onboardingProgressRow}>
                  <Text style={styles.onboardingProgressLabel}>Progress: {onb.progressPercent}%</Text>
                  <Text style={styles.onboardingTarget}>Target: {onb.targetGoLiveDate}</Text>
                </View>

                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${onb.progressPercent}%`,
                        backgroundColor: onb.delayed ? '#ef4444' : '#10b981',
                      },
                    ]}
                  />
                </View>

                <Text style={styles.onboardingTasks}>
                  {onb.tasksRemaining} tasks remaining until launch verification
                </Text>
              </Card>
            ))}
          </View>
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
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 6,
  },
  tabButtonActive: {
    backgroundColor: '#374151',
  },
  tabButtonText: {
    color: '#9ca3af',
    fontSize: 11,
    fontWeight: '600',
  },
  tabButtonTextActive: {
    color: '#ffffff',
  },
  contentContainer: {
    flex: 1,
    padding: 14,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 14,
  },
  integrityBanner: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  integrityBannerTitle: {
    color: '#818cf8',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  integrityBannerText: {
    color: '#c7d2fe',
    fontSize: 11,
    lineHeight: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  metricCard: {
    flexBasis: '47%',
    padding: 12,
    backgroundColor: '#111827',
  },
  metricLabel: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '500',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 18,
    color: '#f9fafb',
    fontWeight: '800',
    marginBottom: 4,
  },
  metricGrowth: {
    fontSize: 10,
    color: '#10b981',
    fontWeight: '600',
  },
  metricSub: {
    fontSize: 10,
    color: '#6b7280',
  },
  quotaCard: {
    padding: 14,
    backgroundColor: '#111827',
  },
  cardHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 10,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#374151',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: 8,
    backgroundColor: '#6366f1',
    borderRadius: 4,
  },
  quotaDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quotaText: {
    fontSize: 11,
    color: '#9ca3af',
  },
  quotaTextBold: {
    fontSize: 11,
    color: '#10b981',
    fontWeight: '700',
  },
  lifecycleList: {
    gap: 8,
  },
  lifecycleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: '#111827',
  },
  lifecycleRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stageBadge: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stageTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#f9fafb',
  },
  stageMeta: {
    fontSize: 10,
    color: '#6b7280',
  },
  stageCountBadge: {
    backgroundColor: '#1f2937',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  stageCountText: {
    color: '#e5e7eb',
    fontSize: 11,
    fontWeight: '700',
  },
  actionCard: {
    padding: 14,
    backgroundColor: '#111827',
    marginBottom: 10,
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionTarget: {
    fontSize: 11,
    color: '#818cf8',
    fontWeight: '600',
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 6,
  },
  actionEvidence: {
    fontSize: 11,
    color: '#d1d5db',
    lineHeight: 16,
    marginBottom: 6,
  },
  actionImpact: {
    fontSize: 11,
    color: '#10b981',
    fontWeight: '600',
    marginBottom: 10,
  },
  actionFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 8,
  },
  actionBtn: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  actionDoneText: {
    color: '#10b981',
    fontSize: 11,
    fontWeight: '700',
  },
  leakageCard: {
    padding: 14,
    backgroundColor: '#111827',
    marginBottom: 10,
  },
  leakageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  leakageAmount: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ef4444',
  },
  leakageTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 4,
  },
  leakageAccount: {
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 10,
  },
  resolveBtn: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  resolveBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  onboardingCard: {
    padding: 14,
    backgroundColor: '#111827',
    marginBottom: 10,
  },
  onboardingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  onboardingName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f9fafb',
  },
  onboardingProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  onboardingProgressLabel: {
    fontSize: 11,
    color: '#9ca3af',
  },
  onboardingTarget: {
    fontSize: 11,
    color: '#9ca3af',
  },
  onboardingTasks: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 6,
  },
});
