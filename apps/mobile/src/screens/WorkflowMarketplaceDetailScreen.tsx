// ==============================================================================
// FLOWREACH AI — MOBILE WORKFLOW MARKETPLACE DETAIL SCREEN
// Phase 21, Stage 13: Template Details, Node Pipeline Preview & Reviews
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Header } from '../components/Header';
import { OfflineBanner } from '../components/OfflineBanner';
import {
  mobileWorkflowService,
  IMobileMarketplaceTemplateDetail,
} from '../services/workflow.service';

interface WorkflowMarketplaceDetailScreenProps {
  route?: {
    params?: {
      templateId?: string;
      slug?: string;
    };
  };
  navigation?: any;
}

export const WorkflowMarketplaceDetailScreen: React.FC<WorkflowMarketplaceDetailScreenProps> = ({
  route,
  navigation,
}) => {
  const templateId = route?.params?.templateId || route?.params?.slug || 'mkt-tpl-1';

  const [template, setTemplate] = useState<IMobileMarketplaceTemplateDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);

  useEffect(() => {
    loadDetail();
  }, [templateId]);

  const loadDetail = async () => {
    try {
      const data = await mobileWorkflowService.getMarketplaceTemplate(templateId);
      setTemplate(data);
    } catch (err) {
      console.warn('[WorkflowMarketplaceDetail] Load error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async () => {
    if (!template) return;
    setIsImporting(true);
    try {
      const result = await mobileWorkflowService.importMarketplaceTemplate(
        template.id,
        `${template.name} (Cloned)`,
        template.department,
      );
      Alert.alert(
        'Workflow Successfully Imported',
        `The workflow has been provisioned into your tenant with brand new UUIDs and isolated execution context. All sensitive tokens have been initialized to {{CONFIGURE_API_KEY}}.`,
        [
          {
            text: 'Open Draft Workflow',
            onPress: () =>
              navigation?.navigate('WorkflowDetail', { workflowId: result.workflowId }),
          },
          { text: 'Stay Here', style: 'cancel' },
        ],
      );
    } catch (err: any) {
      Alert.alert('Import Failed', err?.message || 'Could not instantiate workflow.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewTitle.trim()) {
      Alert.alert('Validation Error', 'Please enter a review title.');
      return;
    }
    if (!template) return;

    setIsSubmittingReview(true);
    try {
      await mobileWorkflowService.submitMarketplaceReview(template.id, {
        rating: reviewRating,
        title: reviewTitle.trim(),
        reviewText: reviewText.trim(),
      });
      Alert.alert('Success', 'Thank you! Your verified community review has been posted.');
      setShowReviewForm(false);
      setReviewTitle('');
      setReviewText('');
      loadDetail();
    } catch (err: any) {
      Alert.alert('Review Error', err?.message || 'Failed to submit review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#818cf8" />
        <Text style={styles.loadingText}>Fetching blueprint details...</Text>
      </View>
    );
  }

  if (!template) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyTitle}>Template Not Found</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Text style={styles.backButtonText}>← Return to Marketplace</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title={template.name}
        subtitle={`v${template.currentVersion} • ${template.authorOrg}`}
        rightAction={{
          label: 'Back',
          onPress: () => navigation?.goBack(),
        }}
      />
      <OfflineBanner />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.metaRow}>
            {template.isFeatured && (
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredBadgeText}>FEATURED</Text>
              </View>
            )}
            <View style={styles.deptBadge}>
              <Text style={styles.deptBadgeText}>{template.department.toUpperCase()}</Text>
            </View>
            <View style={styles.licenseBadge}>
              <Text style={styles.licenseBadgeText}>{template.license} LICENSE</Text>
            </View>
            {template.isVerified && (
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedBadgeText}>✓ VERIFIED CREATOR</Text>
              </View>
            )}
          </View>

          <Text style={styles.titleText}>{template.name}</Text>
          <Text style={styles.headlineText}>{template.headline}</Text>

          {/* Social Proof */}
          <View style={styles.socialProofRow}>
            <Text style={styles.starsText}>{'★'.repeat(Math.floor(template.rating))}</Text>
            <Text style={styles.ratingText}>
              {template.rating.toFixed(1)} ({template.ratingCount} reviews)
            </Text>
            <Text style={styles.dotSeparator}>•</Text>
            <Text style={styles.installsText}>
              📥 {template.installCount.toLocaleString()} installs
            </Text>
          </View>

          {/* 1-Tap Import Primary CTA */}
          <TouchableOpacity
            style={[styles.primaryCta, isImporting && styles.buttonDisabled]}
            onPress={handleImport}
            disabled={isImporting}
          >
            {isImporting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.primaryCtaText}>⚡ Import into Workspace (Draft)</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Security / Sanitization Notice */}
        <View style={styles.securityBox}>
          <Text style={styles.securityIcon}>🔒</Text>
          <View style={styles.securityTextCol}>
            <Text style={styles.securityTitle}>Automated Credential Sanitization</Text>
            <Text style={styles.securityDesc}>
              This template has been scanned for hardcoded credentials. All API keys, secrets, and auth tokens have been replaced with `&#123;&#123;CONFIGURE_API_KEY&#125;&#125;` for your security.
            </Text>
          </View>
        </View>

        {/* Description Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Overview & Specification</Text>
          <Text style={styles.bodyText}>{template.description}</Text>

          <Text style={[styles.sectionHeader, { marginTop: 16 }]}>Tags</Text>
          <View style={styles.tagWrap}>
            {template.tags.map((tag) => (
              <View key={tag} style={styles.tagChip}>
                <Text style={styles.tagChipText}>#{tag}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* DAG / Node Pipeline Preview */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Pipeline Architecture ({template.nodeCount} Steps)</Text>
          <Text style={styles.sectionSubtitle}>
            Deterministic execution sequence verified by AST compiler.
          </Text>

          <View style={styles.pipelineList}>
            {template.nodesPreview?.map((node, index) => (
              <View key={node.nodeKey} style={styles.pipelineStepRow}>
                <View style={styles.stepNumberBadge}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.stepInfoCol}>
                  <Text style={styles.stepNameText}>{node.name}</Text>
                  <Text style={styles.stepTypeText}>
                    Type: {node.type} • Key: {node.nodeKey}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Community Reviews Section */}
        <View style={styles.sectionCard}>
          <View style={styles.reviewsHeaderRow}>
            <View>
              <Text style={styles.sectionHeader}>Community Reviews</Text>
              <Text style={styles.sectionSubtitle}>
                {template.rating.toFixed(1)} out of 5 based on {template.ratingCount} ratings
              </Text>
            </View>
            <TouchableOpacity
              style={styles.addReviewButton}
              onPress={() => setShowReviewForm(!showReviewForm)}
            >
              <Text style={styles.addReviewButtonText}>
                {showReviewForm ? 'Cancel' : '✍️ Review'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Inline Review Form */}
          {showReviewForm && (
            <View style={styles.reviewFormBox}>
              <Text style={styles.formTitle}>Write a Review</Text>
              <View style={styles.starPickerRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity key={star} onPress={() => setReviewRating(star)}>
                    <Text
                      style={[
                        styles.starPickIcon,
                        star <= reviewRating ? styles.starFilled : styles.starEmpty,
                      ]}
                    >
                      ★
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={styles.formInput}
                placeholder="Review Headline (e.g., Flawless execution)"
                placeholderTextColor="#64748b"
                value={reviewTitle}
                onChangeText={setReviewTitle}
              />

              <TextInput
                style={[styles.formInput, styles.formTextArea]}
                placeholder="Share your experience with this workflow template..."
                placeholderTextColor="#64748b"
                multiline
                numberOfLines={3}
                value={reviewText}
                onChangeText={setReviewText}
              />

              <TouchableOpacity
                style={[
                  styles.submitReviewBtn,
                  isSubmittingReview && styles.buttonDisabled,
                ]}
                onPress={handleSubmitReview}
                disabled={isSubmittingReview}
              >
                {isSubmittingReview ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.submitReviewBtnText}>Submit Verified Review</Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Reviews list */}
          <View style={styles.reviewsList}>
            {template.reviews && template.reviews.length > 0 ? (
              template.reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewItem}>
                  <View style={styles.reviewAuthorRow}>
                    <Text style={styles.reviewStars}>{'★'.repeat(rev.rating)}</Text>
                    <Text style={styles.reviewAuthor}>{rev.authorName}</Text>
                    {rev.isVerifiedImport && (
                      <View style={styles.verifiedImportBadge}>
                        <Text style={styles.verifiedImportText}>✓ Verified Import</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.reviewTitleText}>{rev.title}</Text>
                  {rev.reviewText ? (
                    <Text style={styles.reviewBodyText}>{rev.reviewText}</Text>
                  ) : null}
                  <Text style={styles.helpfulText}>
                    👍 {rev.helpfulCount} people found this helpful
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.noReviewsText}>
                No community reviews yet. Be the first to try this template!
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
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
    backgroundColor: '#0f172a',
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 12,
  },
  emptyTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#818cf8',
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  heroCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 18,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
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
  },
  deptBadge: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  deptBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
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
    fontWeight: '700',
  },
  verifiedBadge: {
    backgroundColor: '#1e1b4b',
    borderWidth: 1,
    borderColor: '#6366f1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  verifiedBadgeText: {
    color: '#a5b4fc',
    fontSize: 10,
    fontWeight: '700',
  },
  titleText: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
  },
  headlineText: {
    color: '#cbd5e1',
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  socialProofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  starsText: {
    color: '#f59e0b',
    fontSize: 14,
  },
  ratingText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '600',
  },
  dotSeparator: {
    color: '#475569',
    fontSize: 12,
  },
  installsText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  primaryCta: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryCtaText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  securityBox: {
    flexDirection: 'row',
    backgroundColor: '#022c22',
    borderWidth: 1,
    borderColor: '#059669',
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  securityIcon: {
    fontSize: 18,
  },
  securityTextCol: {
    flex: 1,
  },
  securityTitle: {
    color: '#6ee7b7',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  securityDesc: {
    color: '#a7f3d0',
    fontSize: 11,
    lineHeight: 16,
  },
  sectionCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 16,
  },
  sectionHeader: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  bodyText: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tagChip: {
    backgroundColor: '#0f172a',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagChipText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  pipelineList: {
    marginTop: 12,
    gap: 8,
  },
  pipelineStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 10,
    gap: 10,
  },
  stepNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  stepInfoCol: {
    flex: 1,
  },
  stepNameText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '600',
  },
  stepTypeText: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  reviewsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  addReviewButton: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addReviewButtonText: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
  },
  reviewFormBox: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  formTitle: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  starPickerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  starPickIcon: {
    fontSize: 22,
  },
  starFilled: {
    color: '#f59e0b',
  },
  starEmpty: {
    color: '#475569',
  },
  formInput: {
    backgroundColor: '#1e293b',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: '#f8fafc',
    fontSize: 13,
    marginBottom: 8,
  },
  formTextArea: {
    height: 70,
    textAlignVertical: 'top',
  },
  submitReviewBtn: {
    backgroundColor: '#10b981',
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
  },
  submitReviewBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  reviewsList: {
    marginTop: 14,
    gap: 12,
  },
  reviewItem: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
  },
  reviewAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  reviewStars: {
    color: '#f59e0b',
    fontSize: 12,
  },
  reviewAuthor: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  verifiedImportBadge: {
    backgroundColor: '#064e3b',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  verifiedImportText: {
    color: '#34d399',
    fontSize: 9,
    fontWeight: '700',
  },
  reviewTitleText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  reviewBodyText: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  helpfulText: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 8,
  },
  noReviewsText: {
    color: '#64748b',
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 12,
  },
});
