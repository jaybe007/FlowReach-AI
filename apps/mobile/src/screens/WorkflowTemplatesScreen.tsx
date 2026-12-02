// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW TEMPLATES SCREEN
// Phase 21, Stage 12: Enterprise Domain Blueprints & 1-Tap Instantiation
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
  Alert,
} from 'react-native';
import { Header } from '../components/Header';
import { Badge } from '../components/Badge';
import { OfflineBanner } from '../components/OfflineBanner';
import {
  mobileWorkflowService,
  IMobileTemplateItem,
} from '../services/workflow.service';

interface WorkflowTemplatesScreenProps {
  navigation?: any;
}

export const WorkflowTemplatesScreen: React.FC<WorkflowTemplatesScreenProps> = ({
  navigation,
}) => {
  const [templates, setTemplates] = useState<IMobileTemplateItem[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCreatingId, setIsCreatingId] = useState<string | null>(null);

  const departments = ['ALL', 'sales', 'finance', 'customer_success', 'it'];

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const items = await mobileWorkflowService.listTemplates();
      setTemplates(items);
    } catch (err) {
      console.warn('[WorkflowTemplates] Load error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadTemplates();
  };

  const handleUseTemplate = async (template: IMobileTemplateItem) => {
    setIsCreatingId(template.id);
    try {
      const result = await mobileWorkflowService.createFromTemplate(template.id, `${template.name} (Draft)`);
      Alert.alert(
        'Workflow Created',
        `Blueprint "${template.name}" has been instantiated as a new draft.`,
        [
          {
            text: 'View Workflow',
            onPress: () =>
              navigation?.navigate('WorkflowDetail', { workflowId: result.workflowId }),
          },
          { text: 'Close', style: 'cancel' },
        ],
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not instantiate workflow template.');
    } finally {
      setIsCreatingId(null);
    }
  };

  const filteredTemplates = templates.filter((tpl) => {
    if (selectedDept === 'ALL') return true;
    return tpl.department.toLowerCase() === selectedDept.toLowerCase();
  });

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#818cf8" />
        <Text style={styles.loadingText}>Loading domain blueprints...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="Domain Blueprints"
        subtitle="1-Tap Enterprise Templates"
        showBack
        onBack={() => navigation?.goBack?.() || navigation?.navigate('WorkflowDashboard')}
        rightAction={{
          label: 'AI Studio',
          onPress: () => navigation?.navigate('AiWorkflow'),
        }}
      />
      <OfflineBanner />

      {/* Department Filter Chips */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {departments.map((dept) => (
            <TouchableOpacity
              key={dept}
              style={[styles.filterChip, selectedDept === dept && styles.filterChipActive]}
              onPress={() => setSelectedDept(dept)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedDept === dept && styles.filterChipTextActive,
                ]}
              >
                {dept === 'customer_success' ? 'CS' : dept.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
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
        <View style={styles.introCard}>
          <Text style={styles.introTitle}>🚀 Production-Grade Blueprints</Text>
          <Text style={styles.introSubtitle}>
            Pre-built DAG workflows with verified triggers, SLA rules, HITL gates, and downstream integrations.
          </Text>
        </View>

        {filteredTemplates.map((item) => {
          const isInstantiating = isCreatingId === item.id;
          return (
            <View key={item.id} style={styles.templateCard}>
              <View style={styles.topRow}>
                <View style={styles.iconCircle}>
                  <Text style={styles.iconText}>{item.icon}</Text>
                </View>
                <View style={styles.titleWrap}>
                  <Text style={styles.templateName}>{item.name}</Text>
                  <Text style={styles.deptSub}>{item.department.toUpperCase()} • {item.nodeCount} Steps</Text>
                </View>
                <Badge text={item.category.toUpperCase()} color="blue" />
              </View>

              <Text style={styles.description}>{item.description}</Text>

              <View style={styles.tagsRow}>
                {item.tags.map((t, idx) => (
                  <View key={idx} style={styles.tagPill}>
                    <Text style={styles.tagText}>#{t}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={styles.instantiateBtn}
                onPress={() => handleUseTemplate(item)}
                disabled={isInstantiating}
              >
                {isInstantiating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.instantiateBtnText}>⚡ Use Blueprint</Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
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
  filterBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0b0f19',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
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
  introCard: {
    backgroundColor: 'rgba(79, 70, 229, 0.08)',
    borderColor: 'rgba(79, 70, 229, 0.25)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  introTitle: {
    color: '#a5b4fc',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  introSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 16,
  },
  templateCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  iconText: {
    fontSize: 18,
  },
  titleWrap: {
    flex: 1,
  },
  templateName: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
  deptSub: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  description: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  tagPill: {
    backgroundColor: '#030712',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  tagText: {
    color: '#818cf8',
    fontSize: 11,
  },
  instantiateBtn: {
    backgroundColor: '#4f46e5',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  instantiateBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});