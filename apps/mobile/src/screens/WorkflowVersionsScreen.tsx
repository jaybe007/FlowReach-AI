// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW VERSIONS SCREEN
// Phase 21, Stage 12: Version History, Release Notes & Visual Diff Breakdown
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
import { Badge } from '../components/Badge';
import { OfflineBanner } from '../components/OfflineBanner';
import {
  mobileWorkflowService,
  IMobileWorkflowVersionItem,
} from '../services/workflow.service';

interface WorkflowVersionsScreenProps {
  route?: { params?: { workflowId?: string; workflowName?: string } };
  navigation?: any;
}

export const WorkflowVersionsScreen: React.FC<WorkflowVersionsScreenProps> = ({
  route,
  navigation,
}) => {
  const workflowId = route?.params?.workflowId || 'wf-demo-1';
  const workflowName = route?.params?.workflowName || 'Workflow';

  const [versions, setVersions] = useState<IMobileWorkflowVersionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<IMobileWorkflowVersionItem | null>(null);

  useEffect(() => {
    loadVersions();
  }, [workflowId]);

  const loadVersions = async () => {
    try {
      const items = await mobileWorkflowService.listVersions(workflowId);
      setVersions(items);
      if (items.length > 0) {
        setSelectedVersion(items[0]);
      }
    } catch (err) {
      console.warn('[WorkflowVersions] Load error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadVersions();
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status.toUpperCase()) {
      case 'PUBLISHED':
        return 'green';
      case 'DRAFT':
        return 'yellow';
      case 'ARCHIVED':
      default:
        return 'gray';
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#818cf8" />
        <Text style={styles.loadingText}>Fetching version history...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title={workflowName}
        subtitle="Version History & Diffs"
        showBack
        onBack={() => navigation?.goBack?.() || navigation?.navigate('WorkflowDetail', { workflowId })}
        rightAction={{
          label: 'Viewer',
          onPress: () =>
            navigation?.navigate('WorkflowViewer', { workflowId, workflowName }),
        }}
      />
      <OfflineBanner />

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
        <Text style={styles.sectionTitle}>Immutable Version Releases</Text>

        {versions.map((ver) => {
          const isSelected = selectedVersion?.id === ver.id;
          return (
            <TouchableOpacity
              key={ver.id}
              style={[styles.versionCard, isSelected && styles.versionCardSelected]}
              onPress={() => setSelectedVersion(ver)}
              activeOpacity={0.85}
            >
              <View style={styles.cardTopRow}>
                <View style={styles.versionHeader}>
                  <Text style={styles.versionNum}>Version {ver.version}</Text>
                  <Text style={styles.versionDate}>
                    {new Date(ver.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
                <Badge
                  text={ver.status.toUpperCase()}
                  color={getStatusBadgeColor(ver.status)}
                />
              </View>

              <Text style={styles.releaseNotes}>
                {ver.releaseNotes || 'Production immutable version release snapshot.'}
              </Text>

              <View style={styles.cardFooter}>
                <Text style={styles.stepCountText}>{ver.nodeCount} DAG Steps</Text>
                <Text style={styles.inspectHint}>
                  {isSelected ? '✓ Selected' : 'Tap to compare diff'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Selected Version Comparison Diff Box */}
        {selectedVersion && (
          <View style={styles.diffCard}>
            <Text style={styles.diffTitle}>
              Version {selectedVersion.version} Snapshot Audit
            </Text>
            <View style={styles.diffRow}>
              <Text style={styles.diffLabel}>Status State:</Text>
              <Text style={styles.diffValue}>{selectedVersion.status}</Text>
            </View>
            <View style={styles.diffRow}>
              <Text style={styles.diffLabel}>Execution Steps:</Text>
              <Text style={styles.diffValue}>{selectedVersion.nodeCount} nodes in graph</Text>
            </View>
            <View style={styles.diffRow}>
              <Text style={styles.diffLabel}>Release Notes:</Text>
              <Text style={styles.diffValue}>
                {selectedVersion.releaseNotes || 'No notes provided.'}
              </Text>
            </View>
            <View style={styles.diffRow}>
              <Text style={styles.diffLabel}>Snapshot ID:</Text>
              <Text style={[styles.diffValue, { fontFamily: 'monospace' }]}>
                {selectedVersion.id}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.openGraphBtn}
              onPress={() =>
                navigation?.navigate('WorkflowViewer', {
                  workflowId,
                  workflowName: `${workflowName} (v${selectedVersion.version})`,
                })
              }
            >
              <Text style={styles.openGraphText}>View v{selectedVersion.version} Flowchart Graph</Text>
            </TouchableOpacity>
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
  scrollList: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  versionCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
    marginBottom: 12,
  },
  versionCardSelected: {
    borderColor: '#6366f1',
    borderWidth: 2,
    backgroundColor: '#131b31',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  versionHeader: {
    flex: 1,
  },
  versionNum: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  versionDate: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  releaseNotes: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.04)',
  },
  stepCountText: {
    color: '#818cf8',
    fontSize: 11,
    fontWeight: '600',
  },
  inspectHint: {
    color: '#64748b',
    fontSize: 11,
  },
  diffCard: {
    backgroundColor: '#030712',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
    padding: 16,
    marginTop: 16,
  },
  diffTitle: {
    color: '#a5b4fc',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  diffRow: {
    marginBottom: 8,
  },
  diffLabel: {
    color: '#64748b',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  diffValue: {
    color: '#e2e8f0',
    fontSize: 13,
    marginTop: 2,
  },
  openGraphBtn: {
    backgroundColor: '#4f46e5',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  openGraphText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});