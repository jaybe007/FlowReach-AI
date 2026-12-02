// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW APPROVAL CENTER SCREEN
// Phase 21, Stage 12: Enterprise HITL Inbox, SLA Countdowns & Decision Actions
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
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Header } from '../components/Header';
import { Badge } from '../components/Badge';
import { OfflineBanner } from '../components/OfflineBanner';
import {
  mobileWorkflowService,
  IMobileApprovalItem,
} from '../services/workflow.service';

interface WorkflowApprovalCenterScreenProps {
  navigation?: any;
}

export const WorkflowApprovalCenterScreen: React.FC<WorkflowApprovalCenterScreenProps> = ({
  navigation,
}) => {
  const [approvals, setApprovals] = useState<IMobileApprovalItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  // Decision Modal State
  const [activeItem, setActiveItem] = useState<IMobileApprovalItem | null>(null);
  const [decisionType, setDecisionType] = useState<'APPROVE' | 'REJECT' | 'DELEGATE' | 'CLARIFY' | null>(null);
  const [decisionReason, setDecisionReason] = useState('');
  const [delegateUser, setDelegateUser] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadApprovals();
  }, []);

  const loadApprovals = async () => {
    try {
      const items = await mobileWorkflowService.listPendingApprovals();
      setApprovals(items);
    } catch (err) {
      console.warn('[WorkflowApprovalCenter] Load error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadApprovals();
  };

  const filteredApprovals = approvals.filter((item) => {
    if (priorityFilter === 'ALL') return true;
    return item.priority === priorityFilter;
  });

  const handleOpenAction = (
    item: IMobileApprovalItem,
    type: 'APPROVE' | 'REJECT' | 'DELEGATE' | 'CLARIFY',
  ) => {
    setActiveItem(item);
    setDecisionType(type);
    setDecisionReason('');
    setDelegateUser('');
  };

  const handleSubmitDecision = async () => {
    if (!activeItem || !decisionType) return;
    setIsSubmitting(true);
    try {
      if (decisionType === 'APPROVE' || decisionType === 'REJECT') {
        await mobileWorkflowService.submitApprovalDecision(
          activeItem.id,
          decisionType,
          decisionReason,
        );
        Alert.alert(
          'Decision Submitted',
          `Successfully recorded ${decisionType.toLowerCase()}al for "${activeItem.approvalTitle}".`,
        );
      } else if (decisionType === 'DELEGATE') {
        if (!delegateUser.trim()) {
          Alert.alert('Validation Error', 'Please enter a target user ID or email to delegate to.');
          setIsSubmitting(false);
          return;
        }
        await mobileWorkflowService.delegateApproval(
          activeItem.id,
          delegateUser,
          decisionReason,
        );
        Alert.alert(
          'Approval Delegated',
          `Successfully delegated to ${delegateUser}.`,
        );
      } else if (decisionType === 'CLARIFY') {
        if (!decisionReason.trim()) {
          Alert.alert('Validation Error', 'Please specify what questions or clarifications are needed.');
          setIsSubmitting(false);
          return;
        }
        await mobileWorkflowService.requestApprovalClarification(
          activeItem.id,
          decisionReason,
        );
        Alert.alert('Clarification Requested', 'Questions sent to the requesting user.');
      }

      // Close modal and refresh inbox
      setActiveItem(null);
      setDecisionType(null);
      loadApprovals();
    } catch (err: any) {
      Alert.alert(
        'Submission Failed',
        err?.message || 'Unable to submit decision. Please check your network connection.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
      case 'CRITICAL':
        return '#ef4444'; // Red
      case 'HIGH':
        return '#f97316'; // Orange
      case 'MEDIUM':
        return '#f59e0b'; // Amber
      case 'LOW':
      default:
        return '#10b981'; // Green
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#818cf8" />
        <Text style={styles.loadingText}>Syncing enterprise approval inbox...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="HITL Approval Center"
        subtitle="Stage 9 & 12 • Human-In-The-Loop"
        showBack
        onBack={() => navigation?.goBack?.() || navigation?.navigate('WorkflowDashboard')}
        rightAction={{
          label: 'Refresh',
          onPress: loadApprovals,
        }}
      />
      <OfflineBanner />

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        {['ALL', 'URGENT', 'HIGH', 'MEDIUM'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.filterChip, priorityFilter === tab && styles.filterChipActive]}
            onPress={() => setPriorityFilter(tab)}
          >
            <Text
              style={[
                styles.filterChipText,
                priorityFilter === tab && styles.filterChipTextActive,
              ]}
            >
              {tab}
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
        {filteredApprovals.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🎉</Text>
            <Text style={styles.emptyTitle}>All Clear!</Text>
            <Text style={styles.emptySubtitle}>
              No pending approval requests matching the current filter.
            </Text>
          </View>
        ) : (
          filteredApprovals.map((item) => {
            const pColor = getPriorityColor(item.priority);
            const isBreached = item.isBreached || (item.remainingMinutes !== undefined && item.remainingMinutes <= 0);

            return (
              <View key={item.id} style={styles.approvalCard}>
                {/* Header row */}
                <View style={styles.cardHeader}>
                  <View style={styles.titleWrap}>
                    <Text style={styles.workflowTag}>{item.workflowName}</Text>
                    <Text style={styles.approvalTitle}>{item.approvalTitle}</Text>
                  </View>
                  <View style={[styles.priorityPill, { backgroundColor: `${pColor}20` }]}>
                    <Text style={[styles.priorityText, { color: pColor }]}>
                      {item.priority}
                    </Text>
                  </View>
                </View>

                {/* Context description */}
                <Text style={styles.contextSummary}>{item.contextSummary}</Text>

                {/* SLA and Chain Metadata */}
                <View style={styles.metaRow}>
                  <View style={styles.metaCol}>
                    <Text style={styles.metaLabel}>Requester</Text>
                    <Text style={styles.metaValue}>{item.requestingUserName}</Text>
                  </View>
                  <View style={styles.metaCol}>
                    <Text style={styles.metaLabel}>Approval Level</Text>
                    <Text style={styles.metaValue}>
                      Tier {item.chainLevel} of {item.maxChainLevels}
                    </Text>
                  </View>
                  <View style={styles.metaCol}>
                    <Text style={styles.metaLabel}>SLA Time Left</Text>
                    <Text
                      style={[
                        styles.metaValue,
                        isBreached ? styles.breachText : item.remainingMinutes && item.remainingMinutes < 60 ? styles.warnText : styles.okText,
                      ]}
                    >
                      {isBreached
                        ? '🚨 BREACHED'
                        : `${item.remainingMinutes ?? 120}m remaining`}
                    </Text>
                  </View>
                </View>

                {/* Primary Action Buttons */}
                <View style={styles.actionButtonGroup}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.approveBtn]}
                    onPress={() => handleOpenAction(item, 'APPROVE')}
                  >
                    <Text style={styles.btnTextWhite}>✓ Approve</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.rejectBtn]}
                    onPress={() => handleOpenAction(item, 'REJECT')}
                  >
                    <Text style={styles.btnTextWhite}>✕ Reject</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.secondaryBtn]}
                    onPress={() => handleOpenAction(item, 'DELEGATE')}
                  >
                    <Text style={styles.btnTextGray}>Delegate</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.secondaryBtn]}
                    onPress={() => handleOpenAction(item, 'CLARIFY')}
                  >
                    <Text style={styles.btnTextGray}>Clarify</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Decision Action Modal */}
      <Modal
        visible={!!activeItem && !!decisionType}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setActiveItem(null);
          setDecisionType(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.sheetHandle} />

            <Text style={styles.modalHeading}>
              {decisionType === 'APPROVE' && 'Confirm Approval'}
              {decisionType === 'REJECT' && 'Confirm Rejection'}
              {decisionType === 'DELEGATE' && 'Delegate Approval Request'}
              {decisionType === 'CLARIFY' && 'Request Information / Clarification'}
            </Text>
            <Text style={styles.modalSubheading}>
              Target: {activeItem?.approvalTitle}
            </Text>

            {decisionType === 'DELEGATE' && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Delegate To (User ID or Email):</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. director.operations@flowreach.ai"
                  placeholderTextColor="#64748b"
                  value={delegateUser}
                  onChangeText={setDelegateUser}
                  autoCapitalize="none"
                />
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {decisionType === 'CLARIFY' ? 'Questions for Requester:' : 'Notes / Rationale (Optional):'}
              </Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder={
                  decisionType === 'CLARIFY'
                    ? 'Specify missing documents, invoice numbers, or details required...'
                    : 'Provide audit rationale for this decision...'
                }
                placeholderTextColor="#64748b"
                value={decisionReason}
                onChangeText={setDecisionReason}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => {
                  setActiveItem(null);
                  setDecisionType(null);
                }}
                disabled={isSubmitting}
              >
                <Text style={styles.cancelModalText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitModalBtn,
                  decisionType === 'REJECT' ? styles.dangerSubmitBtn : styles.primarySubmitBtn,
                ]}
                onPress={handleSubmitDecision}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.submitModalText}>
                    {decisionType === 'APPROVE' && 'Submit Approval'}
                    {decisionType === 'REJECT' && 'Confirm Rejection'}
                    {decisionType === 'DELEGATE' && 'Submit Delegation'}
                    {decisionType === 'CLARIFY' && 'Send Clarification'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: '#0b0f19',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#1e293b',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#4f46e5',
  },
  filterChipText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  scrollList: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: 40,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
  },
  approvalCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  titleWrap: {
    flex: 1,
    paddingRight: 8,
  },
  workflowTag: {
    color: '#818cf8',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  approvalTitle: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  priorityPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
  },
  contextSummary: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    backgroundColor: '#030712',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  metaCol: {
    flex: 1,
  },
  metaLabel: {
    color: '#64748b',
    fontSize: 10,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  metaValue: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  okText: {
    color: '#34d399',
  },
  warnText: {
    color: '#fbbf24',
  },
  breachText: {
    color: '#ef4444',
    fontWeight: '700',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveBtn: {
    backgroundColor: '#16a34a',
  },
  rejectBtn: {
    backgroundColor: '#dc2626',
  },
  secondaryBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  btnTextWhite: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  btnTextGray: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#334155',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalHeading: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  modalSubheading: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#030712',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    color: '#ffffff',
    fontSize: 13,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  cancelModalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#1e293b',
    alignItems: 'center',
  },
  cancelModalText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  submitModalBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  primarySubmitBtn: {
    backgroundColor: '#4f46e5',
  },
  dangerSubmitBtn: {
    backgroundColor: '#dc2626',
  },
  submitModalText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});