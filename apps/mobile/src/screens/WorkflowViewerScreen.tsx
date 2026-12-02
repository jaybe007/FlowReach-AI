// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW VIEWER SCREEN
// Phase 21, Stage 12: Vertical Hierarchical Flowchart Graph & Node Inspector
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Header } from '../components/Header';
import { Badge } from '../components/Badge';
import {
  mobileWorkflowService,
  IMobileWorkflowNode,
  IMobileWorkflowEdge,
} from '../services/workflow.service';

interface WorkflowViewerScreenProps {
  route?: { params?: { workflowId?: string; workflowName?: string } };
  navigation?: any;
}

export const WorkflowViewerScreen: React.FC<WorkflowViewerScreenProps> = ({
  route,
  navigation,
}) => {
  const workflowId = route?.params?.workflowId || 'wf-demo-1';
  const workflowName = route?.params?.workflowName || 'Workflow Flowchart';

  const [nodes, setNodes] = useState<IMobileWorkflowNode[]>([]);
  const [edges, setEdges] = useState<IMobileWorkflowEdge[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<IMobileWorkflowNode | null>(null);

  useEffect(() => {
    loadGraph();
  }, [workflowId]);

  const loadGraph = async () => {
    try {
      setIsLoading(true);
      const graph = await mobileWorkflowService.getWorkflowGraph(workflowId);
      setNodes(graph.nodes);
      setEdges(graph.edges);
    } catch (err) {
      console.warn('[WorkflowViewer] Error loading graph:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const getNodeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'trigger':
        return '#0284c7'; // Blue
      case 'action':
        return '#4f46e5'; // Indigo
      case 'condition':
        return '#d97706'; // Amber
      case 'approval':
        return '#ea580c'; // Orange
      case 'ai_prompt':
      case 'ai_step':
        return '#9333ea'; // Purple
      case 'loop':
        return '#059669'; // Emerald
      case 'wait':
        return '#475569'; // Slate
      case 'saga_compensate':
        return '#dc2626'; // Red
      case 'end':
        return '#16a34a'; // Green
      default:
        return '#3b82f6';
    }
  };

  const getNodeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'trigger':
        return '⚡';
      case 'action':
        return '⚙️';
      case 'condition':
        return '🔀';
      case 'approval':
        return '✓';
      case 'ai_prompt':
      case 'ai_step':
        return '🧠';
      case 'loop':
        return '🔁';
      case 'wait':
        return '⏳';
      case 'saga_compensate':
        return '↩️';
      case 'end':
        return '🏁';
      default:
        return '📦';
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#818cf8" />
        <Text style={styles.loadingText}>Rendering flowchart hierarchy...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title={workflowName}
        subtitle="Visual DAG Hierarchy"
        showBack
        onBack={() => navigation?.goBack?.() || navigation?.navigate('WorkflowCatalog')}
        rightAction={{
          label: 'Reload',
          onPress: loadGraph,
        }}
      />

      <ScrollView contentContainerStyle={styles.canvasScroll}>
        <View style={styles.infoBanner}>
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={styles.infoText}>
            Tap any node to view configuration, SLA timeouts, and step variables.
          </Text>
        </View>

        {/* Vertical Flowchart Steps */}
        <View style={styles.graphContainer}>
          {nodes.map((node, index) => {
            const color = getNodeColor(node.type);
            const icon = getNodeIcon(node.type);

            // Find outgoing edge label (e.g., True / False / Next)
            const outgoingEdge = edges.find((e) => e.sourceNodeKey === node.nodeKey);
            const edgeLabel = outgoingEdge?.label;

            return (
              <View key={node.id || node.nodeKey} style={styles.stepWrapper}>
                {/* Flow Node Card */}
                <TouchableOpacity
                  style={[styles.nodeCard, { borderLeftColor: color }]}
                  onPress={() => setSelectedNode(node)}
                  activeOpacity={0.8}
                >
                  <View style={styles.nodeHeaderRow}>
                    <View style={[styles.iconCircle, { backgroundColor: `${color}25` }]}>
                      <Text style={styles.iconSymbol}>{icon}</Text>
                    </View>
                    <View style={styles.nodeMeta}>
                      <Text style={styles.nodeName}>{node.name}</Text>
                      <Text style={styles.nodeKeyText}>ID: {node.nodeKey}</Text>
                    </View>
                    <View style={[styles.typeBadge, { backgroundColor: `${color}20` }]}>
                      <Text style={[styles.typeText, { color }]}>
                        {node.type.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  {node.requiresApproval && (
                    <View style={styles.hitlBadge}>
                      <Text style={styles.hitlBadgeText}>⚠️ HITL Approval Required</Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Connecting Arrow & Label (if not last node) */}
                {index < nodes.length - 1 && (
                  <View style={styles.connectorContainer}>
                    <View style={styles.connectorLine} />
                    {edgeLabel ? (
                      <View style={styles.edgeLabelBadge}>
                        <Text style={styles.edgeLabelText}>{edgeLabel}</Text>
                      </View>
                    ) : (
                      <View style={styles.arrowHead} />
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Node Properties Bottom Sheet Modal */}
      <Modal
        visible={!!selectedNode}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedNode(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />

            {selectedNode && (
              <>
                <View style={styles.sheetHeader}>
                  <View>
                    <Text style={styles.sheetTitle}>{selectedNode.name}</Text>
                    <Text style={styles.sheetSubtitle}>
                      {selectedNode.type.toUpperCase()} • {selectedNode.nodeKey}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => setSelectedNode(null)}
                  >
                    <Text style={styles.closeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.sheetBody}>
                  <Text style={styles.sheetSectionTitle}>Node Configuration</Text>
                  <View style={styles.configBox}>
                    <Text style={styles.configCode}>
                      {JSON.stringify(selectedNode.config || {}, null, 2)}
                    </Text>
                  </View>

                  <Text style={styles.sheetSectionTitle}>Execution Guardrails</Text>
                  <View style={styles.guardrailRow}>
                    <Text style={styles.guardrailLabel}>Approval Gate:</Text>
                    <Text style={styles.guardrailValue}>
                      {selectedNode.requiresApproval ? 'Yes (HITL)' : 'None (Auto)'}
                    </Text>
                  </View>
                  <View style={styles.guardrailRow}>
                    <Text style={styles.guardrailLabel}>Timeout Seconds:</Text>
                    <Text style={styles.guardrailValue}>
                      {selectedNode.timeoutSeconds ? `${selectedNode.timeoutSeconds}s` : '300s (Default)'}
                    </Text>
                  </View>
                  <View style={styles.guardrailRow}>
                    <Text style={styles.guardrailLabel}>Position In DAG:</Text>
                    <Text style={styles.guardrailValue}>
                      X: {selectedNode.x}, Y: {selectedNode.y}
                    </Text>
                  </View>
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
  canvasScroll: {
    padding: 16,
    paddingBottom: 40,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderColor: 'rgba(99, 102, 241, 0.25)',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  infoIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  infoText: {
    flex: 1,
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 16,
  },
  graphContainer: {
    alignItems: 'center',
  },
  stepWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  nodeCard: {
    width: '100%',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderLeftWidth: 4,
    padding: 14,
  },
  nodeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  iconSymbol: {
    fontSize: 16,
  },
  nodeMeta: {
    flex: 1,
  },
  nodeName: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
  nodeKeyText: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  hitlBadge: {
    marginTop: 8,
    backgroundColor: 'rgba(234, 88, 12, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  hitlBadgeText: {
    color: '#fb923c',
    fontSize: 11,
    fontWeight: '600',
  },
  connectorContainer: {
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
  },
  connectorLine: {
    width: 2,
    height: 36,
    backgroundColor: '#334155',
    position: 'absolute',
  },
  arrowHead: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#64748b',
    marginTop: 28,
  },
  edgeLabelBadge: {
    backgroundColor: '#1e293b',
    borderColor: '#475569',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  edgeLabelText: {
    color: '#38bdf8',
    fontSize: 10,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '75%',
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
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    paddingBottom: 12,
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
  sheetBody: {
    marginBottom: 20,
  },
  sheetSectionTitle: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 12,
    marginBottom: 8,
  },
  configBox: {
    backgroundColor: '#030712',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  configCode: {
    color: '#a5b4fc',
    fontSize: 11,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  guardrailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  guardrailLabel: {
    color: '#64748b',
    fontSize: 13,
  },
  guardrailValue: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '600',
  },
});