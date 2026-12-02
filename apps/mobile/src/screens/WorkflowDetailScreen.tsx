// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW DETAIL SCREEN
// Phase 21, Stage 12: Workflow Metadata, Telemetry, and Flow Viewer Navigation
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import {
  mobileWorkflowService,
  IMobileWorkflowItem,
} from '../services/workflow.service';

interface WorkflowDetailScreenProps {
  route?: { params?: { workflowId?: string } };
  navigation?: any;
}

export const WorkflowDetailScreen: React.FC<WorkflowDetailScreenProps> = ({
  route,
  navigation,
}) => {
  const workflowId = route?.params?.workflowId || 'wf-demo-1';
  const [workflow, setWorkflow] = useState<IMobileWorkflowItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    mobileWorkflowService
      .getWorkflow(workflowId)
      .then((data) => setWorkflow(data))
      .catch((err) => console.warn('[WorkflowDetail] Load error:', err))
      .finally(() => setIsLoading(false));
  }, [workflowId]);

  if (isLoading || !workflow) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#818cf8" />
        <Text style={styles.loadingText}>Loading workflow details...</Text>
      </View>
    );
  }

  const successRate = workflow.totalExecutions > 0
    ? ((workflow.successfulExecutions / workflow.totalExecutions) * 100).toFixed(1)
    : '100.0';

  return (
    <View style={styles.container}>
      <Header
        title={workflow.name}
        subtitle={`v${workflow.activeVersion} • ${workflow.department.toUpperCase()}`}
        showBack
        onBack={() => navigation?.goBack?.() || navigation?.navigate('WorkflowCatalog')}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Status Card */}
        <View style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.workflowTitle}>{workflow.name}</Text>
              <Text style={styles.subDept}>Department: {workflow.department.toUpperCase()}</Text>
            </View>
            <Badge
              text={workflow.status.toUpperCase()}
              color={workflow.status === 'active' ? 'green' : 'yellow'}
            />
          </View>

          <Text style={styles.descText}>
            {workflow.description || 'Enterprise DAG workflow definition.'}
          </Text>

          <View style={styles.tagsRow}>
            {workflow.tags?.map((t, idx) => (
              <View key={idx} style={styles.tagPill}>
                <Text style={styles.tagText}>#{t}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Action Buttons: Visual Flow & Executions */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={() =>
              navigation?.navigate('WorkflowViewer', { workflowId: workflow.id, workflowName: workflow.name })
            }
          >
            <Text style={styles.actionIcon}>📊</Text>
            <Text style={styles.actionBtnText}>Visual Flow Viewer</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryActionBtn}
            onPress={() =>
              navigation?.navigate('WorkflowExecutionMonitor', { workflowId: workflow.id })
            }
          >
            <Text style={styles.actionIcon}>⚡</Text>
            <Text style={styles.secondaryBtnText}>Executions</Text>
          </TouchableOpacity>
        </View>

        {/* Telemetry Metrics */}
        <Text style={styles.sectionLabel}>Execution Telemetry</Text>
        <View style={styles.telemetryGrid}>
          <View style={styles.telemetryBox}>
            <Text style={styles.telLabel}>Total Runs</Text>
            <Text style={styles.telValue}>{workflow.totalExecutions}</Text>
          </View>
          <View style={styles.telemetryBox}>
            <Text style={styles.telLabel}>Success Rate</Text>
            <Text style={[styles.telValue, { color: '#34d399' }]}>{successRate}%</Text>
          </View>
          <View style={styles.telemetryBox}>
            <Text style={styles.telLabel}>Successful</Text>
            <Text style={[styles.telValue, { color: '#38bdf8' }]}>{workflow.successfulExecutions}</Text>
          </View>
          <View style={styles.telemetryBox}>
            <Text style={styles.telLabel}>Failures</Text>
            <Text style={[styles.telValue, { color: '#f87171' }]}>{workflow.failedExecutions}</Text>
          </View>
        </View>

        {/* Version Information */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>Active Version</Text>
          <View style={styles.versionRow}>
            <Text style={styles.verLabel}>Published Release:</Text>
            <Text style={styles.verValue}>Version v{workflow.activeVersion}</Text>
          </View>
          <View style={styles.versionRow}>
            <Text style={styles.verLabel}>Created On:</Text>
            <Text style={styles.verValue}>{new Date(workflow.createdAt).toLocaleDateString()}</Text>
          </View>
          <View style={styles.versionRow}>
            <Text style={styles.verLabel}>Last Executed:</Text>
            <Text style={styles.verValue}>
              {workflow.lastExecutedAt
                ? new Date(workflow.lastExecutedAt).toLocaleTimeString()
                : 'Never'}
            </Text>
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
    color: '#64748b',
    fontSize: 12,
    marginTop: 8,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionCard: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  workflowTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
    marginRight: 8,
  },
  subDept: {
    color: '#818cf8',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  descText: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    backgroundColor: '#1e293b',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: {
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  primaryActionBtn: {
    flex: 1,
    backgroundColor: '#4f46e5',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionIcon: {
    fontSize: 14,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  telemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  telemetryBox: {
    width: '48%',
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  telLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '600',
  },
  telValue: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  versionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  verLabel: {
    color: '#64748b',
    fontSize: 11,
  },
  verValue: {
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: '600',
  },
});
