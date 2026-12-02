// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW EXECUTION MONITOR SCREEN
// Phase 21, Stage 12: Real-Time Cluster Executions, Traces & Lifecycle Controls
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
  Alert,
} from 'react-native';
import { Header } from '../components/Header';
import { Badge } from '../components/Badge';
import { OfflineBanner } from '../components/OfflineBanner';
import {
  mobileWorkflowService,
  IMobileExecutionItem,
  IMobileStepRun,
} from '../services/workflow.service';

interface WorkflowExecutionMonitorScreenProps {
  route?: { params?: { initialExecutionId?: string } };
  navigation?: any;
}

export const WorkflowExecutionMonitorScreen: React.FC<WorkflowExecutionMonitorScreenProps> = ({
  route,
  navigation,
}) => {
  const initialExecutionId = route?.params?.initialExecutionId;
  const [executions, setExecutions] = useState<IMobileExecutionItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Detail Modal / Inspector State
  const [selectedExecution, setSelectedExecution] = useState<any | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isActionPending, setIsActionPending] = useState(false);

  useEffect(() => {
    loadExecutions();
  }, []);

  useEffect(() => {
    if (initialExecutionId) {
      inspectExecution(initialExecutionId);
    }
  }, [initialExecutionId]);

  const loadExecutions = async () => {
    try {
      const items = await mobileWorkflowService.listExecutions();
      setExecutions(items);
    } catch (err) {
      console.warn('[WorkflowExecutionMonitor] Load error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadExecutions();
  };

  const inspectExecution = async (id: string) => {
    try {
      setIsLoadingDetail(true);
      const detail = await mobileWorkflowService.getExecutionDetail(id);
      setSelectedExecution(detail);
    } catch (err) {
      Alert.alert('Error', 'Unable to fetch execution details.');
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleControlAction = async (action: 'pause' | 'resume' | 'cancel' | 'retry') => {
    if (!selectedExecution) return;
    setIsActionPending(true);
    try {
      await mobileWorkflowService.controlExecution(selectedExecution.id, action);
      Alert.alert('Action Sent', `Workflow execution ${action} signal dispatched.`);
      // Reload detail and list
      await inspectExecution(selectedExecution.id);
      loadExecutions();
    } catch (err: any) {
      Alert.alert('Action Failed', err?.message || `Unable to ${action} execution.`);
    } finally {
      setIsActionPending(false);
    }
  };

  const filteredExecutions = executions.filter((e) => {
    if (statusFilter === 'ALL') return true;
    return e.status.toLowerCase() === statusFilter.toLowerCase();
  });

  const getStatusBadgeColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'green';
      case 'running':
        return 'blue';
      case 'waiting':
        return 'yellow';
      case 'failed':
        return 'red';
      case 'cancelled':
      case 'paused':
      default:
        return 'gray';
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#818cf8" />
        <Text style={styles.loadingText}>Fetching execution telemetry...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="Execution Monitor"
        subtitle="Cluster Traces & Lifecycle"
        showBack
        onBack={() => navigation?.goBack?.() || navigation?.navigate('WorkflowDashboard')}
        rightAction={{
          label: 'Refresh',
          onPress: loadExecutions,
        }}
      />
      <OfflineBanner />

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        {['ALL', 'RUNNING', 'WAITING', 'FAILED', 'COMPLETED'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.filterChip, statusFilter === tab && styles.filterChipActive]}
            onPress={() => setStatusFilter(tab)}
          >
            <Text
              style={[
                styles.filterChipText,
                statusFilter === tab && styles.filterChipTextActive,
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
        {filteredExecutions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No Executions Found</Text>
            <Text style={styles.emptySubtitle}>
              No cluster runs match the selected status filter.
            </Text>
          </View>
        ) : (
          filteredExecutions.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.executionCard}
              onPress={() => inspectExecution(item.id)}
              activeOpacity={0.85}
            >
              <View style={styles.cardTopRow}>
                <View style={styles.nameWrap}>
                  <Text style={styles.wfNameText}>{item.workflowName}</Text>
                  <Text style={styles.execIdText}>
                    ID: {item.id} • v{item.version}
                  </Text>
                </View>
                <Badge
                  text={item.status.toUpperCase()}
                  color={getStatusBadgeColor(item.status)}
                />
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaItem}>Trigger: {item.triggerType}</Text>
                <Text style={styles.metaItem}>
                  Duration: {item.durationMs ? `${(item.durationMs / 1000).toFixed(2)}s` : 'Active'}
                </Text>
              </View>

              {item.errorMessage && (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText} numberOfLines={2}>
                    🚨 {item.errorMessage}
                  </Text>
                </View>
              )}

              <View style={styles.cardFooter}>
                <Text style={styles.dateText}>
                  {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
                <Text style={styles.inspectHint}>Tap to inspect trace →</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Execution Detail & Step Timeline Modal */}
      <Modal
        visible={!!selectedExecution}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedExecution(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.sheetHandle} />

            {selectedExecution && (
              <>
                <View style={styles.sheetHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetTitle}>{selectedExecution.workflowName}</Text>
                    <Text style={styles.sheetSubtitle}>
                      Run ID: {selectedExecution.id} • {selectedExecution.status.toUpperCase()}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => setSelectedExecution(null)}
                  >
                    <Text style={styles.closeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* Lifecycle Control Buttons */}
                <View style={styles.controlsRow}>
                  {selectedExecution.status === 'running' && (
                    <TouchableOpacity
                      style={[styles.controlBtn, styles.pauseBtn]}
                      onPress={() => handleControlAction('pause')}
                      disabled={isActionPending}
                    >
                      <Text style={styles.controlBtnText}>⏸ Pause</Text>
                    </TouchableOpacity>
                  )}

                  {selectedExecution.status === 'paused' && (
                    <TouchableOpacity
                      style={[styles.controlBtn, styles.resumeBtn]}
                      onPress={() => handleControlAction('resume')}
                      disabled={isActionPending}
                    >
                      <Text style={styles.controlBtnText}>▶ Resume</Text>
                    </TouchableOpacity>
                  )}

                  {(selectedExecution.status === 'running' || selectedExecution.status === 'waiting') && (
                    <TouchableOpacity
                      style={[styles.controlBtn, styles.cancelBtn]}
                      onPress={() => handleControlAction('cancel')}
                      disabled={isActionPending}
                    >
                      <Text style={styles.controlBtnText}>⏹ Cancel</Text>
                    </TouchableOpacity>
                  )}

                  {selectedExecution.status === 'failed' && (
                    <TouchableOpacity
                      style={[styles.controlBtn, styles.retryBtn]}
                      onPress={() => handleControlAction('retry')}
                      disabled={isActionPending}
                    >
                      <Text style={styles.controlBtnText}>🔄 Retry From Error</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Step Timeline & Logs */}
                <ScrollView style={styles.timelineScroll}>
                  <Text style={styles.sectionHeader}>Step Execution Timeline</Text>
                  {(selectedExecution.stepRuns || []).map((step: IMobileStepRun, idx: number) => (
                    <View key={step.id || idx} style={styles.timelineItem}>
                      <View style={styles.timelineDotLine}>
                        <View
                          style={[
                            styles.timelineDot,
                            step.status === 'completed'
                              ? styles.dotGreen
                              : step.status === 'failed'
                              ? styles.dotRed
                              : styles.dotYellow,
                          ]}
                        />
                        {idx < (selectedExecution.stepRuns.length - 1) && (
                          <View style={styles.timelineLine} />
                        )}
                      </View>

                      <View style={styles.stepContent}>
                        <View style={styles.stepHeader}>
                          <Text style={styles.stepName}>{step.stepName || step.nodeKey}</Text>
                          <Text style={styles.stepDuration}>
                            {step.durationMs ? `${step.durationMs}ms` : 'active'}
                          </Text>
                        </View>
                        <Text style={styles.stepMeta}>
                          Attempt #{step.attemptNumber} • Key: {step.nodeKey}
                        </Text>

                        {step.errorMessage && (
                          <Text style={styles.stepError}>⚠️ {step.errorMessage}</Text>
                        )}

                        {/* Step Logs Console */}
                        {step.logs && step.logs.length > 0 && (
                          <View style={styles.logConsole}>
                            {step.logs.map((log, lIdx) => (
                              <Text key={lIdx} style={styles.logLine}>
                                <Text style={styles.logTimestamp}>
                                  [{new Date(log.timestamp).toLocaleTimeString()}]
                                </Text>{' '}
                                <Text
                                  style={
                                    log.level === 'ERROR'
                                      ? styles.logError
                                      : log.level === 'WARN'
                                      ? styles.logWarn
                                      : styles.logInfo
                                  }
                                >
                                  {log.level}:
                                </Text>{' '}
                                {log.message}
                              </Text>
                            ))}
                          </View>
                        )}
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </>
            )}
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#1e293b',
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#4f46e5',
  },
  filterChipText: {
    color: '#94a3b8',
    fontSize: 11,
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
  executionCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 14,
    marginBottom: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  nameWrap: {
    flex: 1,
    paddingRight: 8,
  },
  wfNameText: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
  execIdText: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  metaItem: {
    color: '#94a3b8',
    fontSize: 12,
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.25)',
    borderWidth: 1,
    borderRadius: 6,
    padding: 8,
    marginTop: 6,
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 11,
    lineHeight: 15,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.04)',
  },
  dateText: {
    color: '#64748b',
    fontSize: 11,
  },
  inspectHint: {
    color: '#818cf8',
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
    maxHeight: '85%',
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
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    paddingBottom: 10,
  },
  sheetTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  sheetSubtitle: {
    color: '#818cf8',
    fontSize: 11,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  closeBtn: {
    padding: 6,
  },
  closeBtnText: {
    color: '#94a3b8',
    fontSize: 16,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  controlBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  pauseBtn: {
    backgroundColor: '#d97706',
  },
  resumeBtn: {
    backgroundColor: '#16a34a',
  },
  cancelBtn: {
    backgroundColor: '#dc2626',
  },
  retryBtn: {
    backgroundColor: '#4f46e5',
  },
  controlBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  timelineScroll: {
    marginBottom: 20,
  },
  sectionHeader: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timelineDotLine: {
    alignItems: 'center',
    width: 20,
    marginRight: 10,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  dotGreen: {
    backgroundColor: '#34d399',
  },
  dotRed: {
    backgroundColor: '#ef4444',
  },
  dotYellow: {
    backgroundColor: '#fbbf24',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#334155',
    marginTop: 4,
  },
  stepContent: {
    flex: 1,
    backgroundColor: '#030712',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepName: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
  },
  stepDuration: {
    color: '#94a3b8',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  stepMeta: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  stepError: {
    color: '#fca5a5',
    fontSize: 11,
    marginTop: 6,
  },
  logConsole: {
    backgroundColor: '#000000',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  logLine: {
    fontSize: 10,
    fontFamily: 'monospace',
    color: '#cbd5e1',
    lineHeight: 14,
  },
  logTimestamp: {
    color: '#475569',
  },
  logInfo: {
    color: '#38bdf8',
    fontWeight: '700',
  },
  logWarn: {
    color: '#f59e0b',
    fontWeight: '700',
  },
  logError: {
    color: '#ef4444',
    fontWeight: '700',
  },
});