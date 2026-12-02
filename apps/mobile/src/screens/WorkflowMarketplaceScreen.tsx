// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW MARKETPLACE SCREEN
// Phase 21, Stage 13: Enterprise Workflow Marketplace, Sharing & Community Templates
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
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
  IMobileMarketplaceTemplateItem,
} from '../services/workflow.service';

interface WorkflowMarketplaceScreenProps {
  navigation?: any;
}

export const WorkflowMarketplaceScreen: React.FC<WorkflowMarketplaceScreenProps> = ({
  navigation,
}) => {
  const [templates, setTemplates] = useState<IMobileMarketplaceTemplateItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);

  const categories = [
    { label: 'All Domains', value: 'ALL' },
    { label: 'Sales', value: 'sales' },
    { label: 'Finance', value: 'finance' },
    { label: 'Customer Success', value: 'customer_success' },
    { label: 'IT & SecOps', value: 'it' },
  ];

  useEffect(() => {
    loadMarketplace();
  }, [selectedDept]);

  const loadMarketplace = async () => {
    try {
      const res = await mobileWorkflowService.searchMarketplace({
        category: selectedDept,
        query: searchQuery,
      });
      setTemplates(res.items);
    } catch (err) {
      console.warn('[WorkflowMarketplace] Load error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleSearch = () => {
    setIsLoading(true);
    loadMarketplace();
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadMarketplace();
  };

  const handleImport = async (template: IMobileMarketplaceTemplateItem) => {
    setImportingId(template.id);
    try {
      const result = await mobileWorkflowService.importMarketplaceTemplate(
        template.id,
        `${template.name} (Imported)`,
        template.department,
      );
      Alert.alert(
        'Workflow Imported Successfully',
        `"${template.name}" has been cloned into your organization's workspace as an isolated draft. All credentials have been safely sanitized with {{CONFIGURE_API_KEY}} placeholders.`,
        [
          {
            text: 'Open Workflow',
            onPress: () =>
              navigation?.navigate('WorkflowDetail', { workflowId: result.workflowId }),
          },
          { text: 'Done', style: 'cancel' },
        ],
      );
    } catch (err: any) {
      Alert.alert('Import Failed', err?.message || 'Unable to import template.');
    } finally {
      setImportingId(null);
    }
  };

  const renderStars = (rating: number) => {
    const fullStars = Math.floor(rating);
    return '★'.repeat(fullStars) + (rating % 1 >= 0.5 ? '½' : '');
  };

  return (
    <View style={styles.container}>
      <Header
        title="Workflow Marketplace"
        subtitle="Phase 21 • Community & Verified Templates"
        rightAction={{
          label: 'Blueprints',
          onPress: () => navigation?.navigate('WorkflowTemplates'),
        }}
      />
      <OfflineBanner />

      {/* Search Header */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputRow}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search templates, integrations, tags..."
            placeholderTextColor="#64748b"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery('');
                setTimeout(loadMarketplace, 50);
              }}
            >
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
          contentContainerStyle={styles.categoryContent}
        >
          {categories.map((cat) => {
            const isSelected = selectedDept === cat.value;
            return (
              <TouchableOpacity
                key={cat.value}
                style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
                onPress={() => setSelectedDept(cat.value)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    isSelected && styles.categoryTextActive,
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color="#818cf8" />
          <Text style={styles.loadingText}>Connecting to Workflow Marketplace...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor="#818cf8"
            />
          }
        >
          {/* Trust & Zero-Leakage Banner */}
          <View style={styles.trustBanner}>
            <Text style={styles.trustIcon}>🛡️</Text>
            <View style={styles.trustTextCol}>
              <Text style={styles.trustTitle}>Zero-Trust Multi-Tenancy</Text>
              <Text style={styles.trustDesc}>
                All templates execute in complete tenant isolation. API credentials and customer data are automatically wiped with configuration tokens.
              </Text>
            </View>
          </View>

          {templates.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyTitle}>No Matching Templates</Text>
              <Text style={styles.emptySubtitle}>
                Try adjusting your search criteria or domain filter.
              </Text>
            </View>
          ) : (
            templates.map((tpl) => (
              <View key={tpl.id} style={styles.card}>
                {/* Header row */}
                <View style={styles.cardHeader}>
                  <View style={styles.titleCol}>
                    <View style={styles.badgeRow}>
                      {tpl.isFeatured && (
                        <View style={styles.featuredBadge}>
                          <Text style={styles.featuredBadgeText}>FEATURED</Text>
                        </View>
                      )}
                      <View style={styles.versionBadge}>
                        <Text style={styles.versionBadgeText}>v{tpl.currentVersion}</Text>
                      </View>
                      <View style={styles.licenseBadge}>
                        <Text style={styles.licenseBadgeText}>{tpl.license}</Text>
                      </View>
                    </View>
                    <Text style={styles.cardTitle}>{tpl.name}</Text>
                    <View style={styles.authorRow}>
                      <Text style={styles.authorText}>by {tpl.authorOrg}</Text>
                      {tpl.isVerified && (
                        <View style={styles.verifiedPill}>
                          <Text style={styles.verifiedText}>✓ Verified</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                {/* Headline & Description */}
                <Text style={styles.headlineText}>{tpl.headline}</Text>
                <Text style={styles.descriptionText} numberOfLines={2}>
                  {tpl.description}
                </Text>

                {/* Metrics: Rating, Installs, Node count */}
                <View style={styles.metricsRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.ratingStars}>{renderStars(tpl.rating)}</Text>
                    <Text style={styles.ratingNumber}>
                      {tpl.rating.toFixed(1)} ({tpl.ratingCount})
                    </Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>📥 {tpl.installCount.toLocaleString()} installs</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>⚙️ {tpl.nodeCount} nodes</Text>
                  </View>
                </View>

                {/* Tags row */}
                <View style={styles.tagContainer}>
                  {tpl.tags.slice(0, 4).map((tag) => (
                    <View key={tag} style={styles.tagPill}>
                      <Text style={styles.tagText}>#{tag}</Text>
                    </View>
                  ))}
                </View>

                {/* Card Actions */}
                <View style={styles.cardActionRow}>
                  <TouchableOpacity
                    style={styles.inspectButton}
                    onPress={() =>
                      navigation?.navigate('WorkflowMarketplaceDetail', {
                        templateId: tpl.id,
                        slug: tpl.slug,
                      })
                    }
                  >
                    <Text style={styles.inspectButtonText}>Inspect Blueprint</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.importButton,
                      importingId === tpl.id && styles.buttonDisabled,
                    ]}
                    onPress={() => handleImport(tpl)}
                    disabled={importingId === tpl.id}
                  >
                    {importingId === tpl.id ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.importButtonText}>⚡ 1-Tap Import</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 12,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#f8fafc',
    fontSize: 14,
  },
  clearIcon: {
    color: '#94a3b8',
    fontSize: 14,
    padding: 4,
  },
  categoryScroll: {
    marginTop: 10,
    marginBottom: 6,
  },
  categoryContent: {
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  categoryChipActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#60a5fa',
  },
  categoryText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  trustBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1b4b',
    borderWidth: 1,
    borderColor: '#4338ca',
    borderRadius: 10,
    padding: 12,
    gap: 12,
  },
  trustIcon: {
    fontSize: 22,
  },
  trustTextCol: {
    flex: 1,
  },
  trustTitle: {
    color: '#a5b4fc',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  trustDesc: {
    color: '#cbd5e1',
    fontSize: 11,
    lineHeight: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtitle: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  titleCol: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  featuredBadge: {
    backgroundColor: '#d97706',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  featuredBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  versionBadge: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#334155',
  },
  versionBadgeText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
  },
  licenseBadge: {
    backgroundColor: '#064e3b',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  licenseBadgeText: {
    color: '#6ee7b7',
    fontSize: 10,
    fontWeight: '600',
  },
  cardTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  authorText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  verifiedPill: {
    backgroundColor: '#064e3b',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  verifiedText: {
    color: '#34d399',
    fontSize: 10,
    fontWeight: '700',
  },
  headlineText: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 6,
  },
  descriptionText: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 12,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingStars: {
    color: '#f59e0b',
    fontSize: 12,
  },
  ratingNumber: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '600',
  },
  metricDivider: {
    width: 1,
    height: 12,
    backgroundColor: '#334155',
    marginHorizontal: 10,
  },
  metricLabel: {
    color: '#94a3b8',
    fontSize: 11,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  tagPill: {
    backgroundColor: '#0f172a',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tagText: {
    color: '#64748b',
    fontSize: 11,
  },
  cardActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  inspectButton: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  inspectButtonText: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '600',
  },
  importButton: {
    flex: 1.2,
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
