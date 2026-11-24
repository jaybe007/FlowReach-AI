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
import { syncEngine } from '../services/sync.service';

interface ProposalItem {
  id: string;
  agentName: string;
  prospectName: string;
  proposalType: string;
  riskLevel: 'high' | 'medium' | 'low';
  estimatedValue: string;
  summary: string;
  createdAt: string;
}

export const ApprovalCenterScreen: React.FC = () => {
  const [proposals, setProposals] = useState<ProposalItem[]>([
    {
      id: 'appr-001',
      agentName: 'Deal Proposal Agent',
      prospectName: 'Apex Logistics Global',
      proposalType: 'High-Volume Enterprise Discount (18%)',
      riskLevel: 'high',
      estimatedValue: '$180,000 ARR',
      summary: 'Automated discount rule triggered for 3-year upfront commitment. Requires Director approval.',
      createdAt: '12 mins ago',
    },
    {
      id: 'appr-002',
      agentName: 'Outreach Agent',
      prospectName: 'Zenith Health Diagnostics',
      proposalType: 'Custom Multi-Channel Sequence',
      riskLevel: 'medium',
      estimatedValue: '$95,000 ARR',
      summary: 'Personalized Telegram & Email sequence referencing recent Series B announcement.',
      createdAt: '35 mins ago',
    },
    {
      id: 'appr-003',
      agentName: 'Retention Agent',
      prospectName: 'FinServe West Africa',
      proposalType: 'Proactive SLA Renewal Extension',
      riskLevel: 'low',
      estimatedValue: '$64,000 ARR',
      summary: 'Customer health score dropped below 70; automated executive check-in proposed.',
      createdAt: '1 hour ago',
    },
  ]);

  const handleDecision = (id: string, decision: 'approved' | 'rejected') => {
    const item = proposals.find((p) => p.id === id);
    if (!item) return;

    // Enqueue approval action for offline sync resilience
    syncEngine.enqueueDraft('approval_response', 'update', {
      approvalId: id,
      decision,
      decidedAt: new Date().toISOString(),
    });

    setProposals((prev) => prev.filter((p) => p.id !== id));
    Alert.alert(
      decision === 'approved' ? 'Proposal Approved' : 'Proposal Rejected',
      `Action recorded for ${item.prospectName}. Dispatched to execution pipeline.`,
    );
  };

  const handleApproveAll = () => {
    proposals.forEach((p) => {
      syncEngine.enqueueDraft('approval_response', 'update', {
        approvalId: p.id,
        decision: 'approved',
      });
    });
    setProposals([]);
    Alert.alert('Batch Approved', 'All pending agent operations have been approved.');
  };

  return (
    <View style={styles.container}>
      <Header
        title="Mobile Approval Center"
        subtitle={`${proposals.length} operations requiring authorization`}
        rightActionText={proposals.length > 0 ? 'Approve All' : undefined}
        onRightAction={handleApproveAll}
      />

      <ScrollView style={styles.content}>
        {proposals.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>
              All proposals have been reviewed. No pending approvals at this time.
            </Text>
          </Card>
        ) : (
          proposals.map((item) => (
            <Card key={item.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.prospectName}>{item.prospectName}</Text>
                  <Text style={styles.agentSub}>{item.agentName} • {item.createdAt}</Text>
                </View>
                <Badge
                  label={`${item.riskLevel.toUpperCase()} RISK`}
                  variant={
                    item.riskLevel === 'high'
                      ? 'danger'
                      : item.riskLevel === 'medium'
                      ? 'warning'
                      : 'primary'
                  }
                />
              </View>

              <View style={styles.typeBox}>
                <Text style={styles.typeText}>{item.proposalType}</Text>
                <Text style={styles.valText}>{item.estimatedValue}</Text>
              </View>

              <Text style={styles.summaryText}>{item.summary}</Text>

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.rejectBtn}
                  onPress={() => handleDecision(item.id, 'rejected')}
                >
                  <Text style={styles.rejectBtnText}>Reject</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.approveBtn}
                  onPress={() => handleDecision(item.id, 'approved')}
                >
                  <Text style={styles.approveBtnText}>Approve & Execute</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))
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
  content: {
    padding: 16,
  },
  card: {
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  prospectName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  agentSub: {
    color: '#818cf8',
    fontSize: 12,
    marginTop: 2,
  },
  typeBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    padding: 10,
    borderRadius: 8,
    marginVertical: 8,
  },
  typeText: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '600',
  },
  valText: {
    color: '#4ade80',
    fontSize: 13,
    fontWeight: '700',
  },
  summaryText: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 14,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejectBtnText: {
    color: '#f87171',
    fontWeight: '700',
    fontSize: 13,
  },
  approveBtn: {
    flex: 2,
    backgroundColor: '#4f46e5',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  approveBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  emptyText: {
    color: '#64748b',
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
});
