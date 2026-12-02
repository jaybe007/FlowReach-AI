// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW CATALOG SCREEN
// Phase 21, Stage 12: Mobile Workflow Browsing, Search, Filters & Draft Creation
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import { OfflineBanner } from '../components/OfflineBanner';
import {
  mobileWorkflowService,
  IMobileWorkflowItem,
} from '../services/workflow.service';

interface WorkflowCatalogScreenProps {
  navigation?: any;
}

export const WorkflowCatalogScreen: React.FC<WorkflowCatalogScreenProps> = ({
  navigation,
}) => {
  const [workflows, setWorkflows] = useState<IMobileWorkflowItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadCatalog = async () => {
    try {
      const items = await mobileWorkflowService.listWorkflows(selectedDept);
      setWorkflows(items);
    } catch (err) {
      console.warn('[WorkflowCatalog] Error loading workflows:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, [selectedDept]);

  const onRefresh = () => {
    setIsRefreshing(true);
    loadCatalog();
  };

  const departments = ['ALL', 'sales', 'finance', 'support', 'onboarding', 'marketing'];

  const filteredWorkflows = workflows.filter((w) => {
    const matchesSearch =
      w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.description && w.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  return (
    <View style={styles.container}>
      <Header
        title="Enterprise Workflows"
        subtitle="Catalog & Pipelines"
        showBack
        onBack={() => navigation?.goBack?.() || navigation?.navigate('WorkflowDashboard')}
        rightAction={{
          label: '+ New',
          onPress: () => navigation?.navigate('AiWorkflow'),
        }}
      />
      <OfflineBanner />

      {/* Search Input Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search workflows by name or keyword..."
          placeholderTextColor="#64748b"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Department Filter Chips */}
      <View style={styles.chipScrollContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {departments.map((dept) => {
            const isSelected = selectedDept === dept;
            return (
              <TouchableOpacity
                key={dept}
                style={[styles.chip, isSelected && styles.chipActive]}
                onPress={() => setSelectedDept(dept)}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                  {dept === 'ALL' ? 'All Departments' : dept.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Workflow Cards List */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#818cf8"
          />
        }
      >
        {isLoading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color="#818cf8" />
            <Text style={styles.loadingText}>Loading workflows...</Text>
          </View>
        ) : filteredWorkflows.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={styles.emptyIcon}>🔄</Text>
            <Text style={styles.emptyTitle}>No workflows found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your search query or department filter.</Text>
          </View>
        ) : (
          filteredWorkflows.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.workflowCard}
              onPress={() =>
                navigation?.navigate('WorkflowDetail', { workflowId: item.id })
              }
              activeOpacity={0.8}
            >
              <View style={styles.cardTop}>
                <View style={styles.titleContainer}>
                  <Text style={styles.workflowName}>{item.name}</Text>
                  <Text style={styles.departmentBadge}>{item.department.toUpperCase()}</Text>
                </View>
                <Badge
                  text={item.status.toUpperCase()}
                  color={item.status === 'active' ? 'green' : 'yellow'}
                />
              </View>

              <Text style={styles.description} numberOfLines={2}>
                {item.description || 'Enterprise DAG automation pipeline.'}
              </Text>

              <View style={styles.cardFooter}>
                <View style={styles.versionPill}>
                  <Text style={styles.versionText}>v{item.activeVersion}</Text>
                </View>
                <Text style={styles.footerMeta}>
                  {item.totalExecutions} runs • {item.successfulExecutions} success
                </Text>
                <Text style={styles.arrowIcon}>→</Text>
              </View>
            </TouchableOpacity>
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
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchInput: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 12,
  },
  chipScrollContainer: {
    paddingVertical: 8,
  },
  chipRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#6366f1',
  },
  chipText: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingBottom: 30,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  loadingText: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 8,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 4,
  },
  workflowCard: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  titleContainer: {
    flex: 1,
    marginRight: 8,
  },
  workflowName: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
  },
  departmentBadge: {
    color: '#818cf8',
    fontSize: 9,
    fontWeight: '700',
    marginTop: 2,
  },
  description: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 8,
  },
  versionPill: {
    backgroundColor: '#1e293b',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  versionText: {
    color: '#cbd5e1',
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
  },
  footerMeta: {
    color: '#64748b',
    fontSize: 10,
  },
  arrowIcon: {
    color: '#64748b',
    fontSize: 14,
  },
});
