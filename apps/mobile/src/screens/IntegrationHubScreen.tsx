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

interface MobileIntegrationAccount {
  id: string;
  name: string;
  providerKey: string;
  accountIdentifier: string;
  status: 'active' | 'degraded' | 'offline';
  latencyMs: number;
  lastSync: string;
  category: string;
}

interface MobileApprovalRequest {
  id: string;
  providerName: string;
  requester: string;
  justification: string;
  status: 'pending' | 'approved' | 'rejected';
}

interface MobileAgentAction {
  id: string;
  agent: string;
  action: string;
  target: string;
  timestamp: string;
  status: 'success' | 'failed';
}

export const IntegrationHubScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'connected' | 'approvals' | 'activity'>('connected');

  const [connectedApps, setConnectedApps] = useState<MobileIntegrationAccount[]>([
    {
      id: 'acc-1',
      name: 'HubSpot Global CRM',
      providerKey: 'hubspot',
      accountIdentifier: 'sales-primary',
      status: 'active',
      latencyMs: 95,
      lastSync: '10 mins ago',
      category: 'CRM',
    },
    {
      id: 'acc-2',
      name: 'Slack HQ Workspace',
      providerKey: 'slack',
      accountIdentifier: 'hq-workspace',
      status: 'active',
      latencyMs: 64,
      lastSync: 'Real-time Webhook',
      category: 'Communication',
    },
    {
      id: 'acc-3',
      name: 'Salesforce Enterprise Org',
      providerKey: 'salesforce',
      accountIdentifier: 'enterprise-na',
      status: 'active',
      latencyMs: 142,
      lastSync: '45 mins ago',
      category: 'CRM',
    },
    {
      id: 'acc-4',
      name: 'Shopify Flagship Store',
      providerKey: 'shopify',
      accountIdentifier: 'primary-store',
      status: 'active',
      latencyMs: 110,
      lastSync: '1 hour ago',
      category: 'E-Commerce',
    },
  ]);

  const [approvals, setApprovals] = useState<MobileApprovalRequest[]>([
    {
      id: 'req-1',
      providerName: 'Jira Software Cloud',
      requester: 'eng-lead-01',
      justification: 'Sync onboarding customer tasks with engineering sprint backlog.',
      status: 'pending',
    },
    {
      id: 'req-2',
      providerName: 'Twilio SMS Gateway',
      requester: 'sales-ops-lead',
      justification: 'Enable automated SMS follow-up alerts for urgent high-intent leads.',
      status: 'pending',
    },
  ]);

  const [agentActivities, setAgentActivities] = useState<MobileAgentAction[]>([
    {
      id: 'act-1',
      agent: 'Sales Closing Agent',
      action: 'crm_create_opportunity',
      target: 'HubSpot: Acme Corp ($48,000 ARR)',
      timestamp: '15 mins ago',
      status: 'success',
    },
    {
      id: 'act-2',
      agent: 'Marketing Agent',
      action: 'send_slack_alert',
      target: 'Slack: #sales-wins',
      timestamp: '32 mins ago',
      status: 'success',
    },
    {
      id: 'act-3',
      agent: 'CS Agent',
      action: 'log_customer_issue',
      target: 'Jira: FLOW-1042',
      timestamp: '1 hour ago',
      status: 'success',
    },
  ]);

  const handleApprove = (id: string, name: string) => {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'approved' } : a)),
    );
    Alert.alert('Integration Approved', `${name} connection request approved and provisioned.`);
  };

  const handleReject = (id: string, name: string) => {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'rejected' } : a)),
    );
    Alert.alert('Request Rejected', `${name} request was declined.`);
  };

  return (
    <View style={styles.container}>
      <Header
        title="Integration Hub"
        subtitle="Connected Systems & External APIs"
      />

      {/* Segmented Control Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'connected' && styles.tabButtonActive]}
          onPress={() => setActiveTab('connected')}
        >
          <Text style={[styles.tabButtonText, activeTab === 'connected' && styles.tabButtonTextActive]}>
            Connected ({connectedApps.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'approvals' && styles.tabButtonActive]}
          onPress={() => setActiveTab('approvals')}
        >
          <Text style={[styles.tabButtonText, activeTab === 'approvals' && styles.tabButtonTextActive]}>
            Approvals ({approvals.filter((a) => a.status === 'pending').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'activity' && styles.tabButtonActive]}
          onPress={() => setActiveTab('activity')}
        >
          <Text style={[styles.tabButtonText, activeTab === 'activity' && styles.tabButtonTextActive]}>
            Agent Log
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* TAB 1: CONNECTED APPS */}
        {activeTab === 'connected' && (
          <View style={styles.section}>
            <View style={styles.summaryBanner}>
              <Text style={styles.summaryBannerTitle}>🔗 Enterprise Connectivity</Text>
              <Text style={styles.summaryBannerText}>
                {connectedApps.length} external systems connected with AES-256 encrypted credential vaulting and multi-tenant isolation.
              </Text>
            </View>

            {connectedApps.map((app) => (
              <Card key={app.id} style={styles.accountCard}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.accountName}>{app.name}</Text>
                    <Text style={styles.accountIdentifier}>
                      {app.category} • ID: {app.accountIdentifier}
                    </Text>
                  </View>
                  <Badge label="HEALTHY" variant="success" />
                </View>

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>Latency: {app.latencyMs}ms</Text>
                  <Text style={styles.metaText}>Last Sync: {app.lastSync}</Text>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* TAB 2: APPROVALS */}
        {activeTab === 'approvals' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Employee Connection Requests</Text>
            <Text style={styles.sectionSubtitle}>
              Review and authorize external application access under enterprise governance policies.
            </Text>

            {approvals.map((req) => (
              <Card key={req.id} style={styles.approvalCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.approvalProvider}>{req.providerName}</Text>
                  <Badge
                    label={req.status.toUpperCase()}
                    variant={req.status === 'approved' ? 'success' : req.status === 'rejected' ? 'danger' : 'warning'}
                  />
                </View>

                <Text style={styles.approvalJustification}>{req.justification}</Text>
                <Text style={styles.approvalRequester}>Requested by: {req.requester}</Text>

                {req.status === 'pending' && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleApprove(req.id, req.providerName)}
                    >
                      <Text style={styles.approveBtnText}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleReject(req.id, req.providerName)}
                    >
                      <Text style={styles.rejectBtnText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </Card>
            ))}
          </View>
        )}

        {/* TAB 3: AGENT ACTIVITY */}
        {activeTab === 'activity' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Audited AI Agent Third-Party Actions</Text>
            <Text style={styles.sectionSubtitle}>
              Real-time audit log of autonomous agents interacting with connected enterprise systems.
            </Text>

            {agentActivities.map((act) => (
              <Card key={act.id} style={styles.activityCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.activityAgent}>{act.agent}</Text>
                  <Badge label="SUCCESS" variant="success" />
                </View>

                <Text style={styles.activityAction}>{act.action}</Text>
                <Text style={styles.activityTarget}>{act.target}</Text>
                <Text style={styles.activityTime}>{act.timestamp}</Text>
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
  summaryBanner: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  summaryBannerTitle: {
    color: '#818cf8',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  summaryBannerText: {
    color: '#c7d2fe',
    fontSize: 11,
    lineHeight: 16,
  },
  accountCard: {
    padding: 14,
    backgroundColor: '#111827',
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  accountName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f9fafb',
  },
  accountIdentifier: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 8,
    marginTop: 4,
  },
  metaText: {
    fontSize: 11,
    color: '#6b7280',
  },
  approvalCard: {
    padding: 14,
    backgroundColor: '#111827',
    marginBottom: 10,
  },
  approvalProvider: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f9fafb',
  },
  approvalJustification: {
    fontSize: 12,
    color: '#d1d5db',
    lineHeight: 17,
    marginVertical: 6,
  },
  approvalRequester: {
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 8,
  },
  approveBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
  },
  approveBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  rejectBtn: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
  },
  rejectBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  activityCard: {
    padding: 14,
    backgroundColor: '#111827',
    marginBottom: 10,
  },
  activityAgent: {
    fontSize: 13,
    fontWeight: '700',
    color: '#818cf8',
  },
  activityAction: {
    fontSize: 12,
    fontWeight: '600',
    color: '#f9fafb',
    marginTop: 2,
  },
  activityTarget: {
    fontSize: 11,
    color: '#d1d5db',
    marginTop: 2,
  },
  activityTime: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 6,
  },
});
