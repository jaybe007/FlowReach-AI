// ==============================================================================
// FLOWREACH AI — WORKFLOW MARKETPLACE VIEW
// Phase 21, Stage 13: Enterprise Workflow Marketplace, Sharing & Community Hub
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Search,
  Filter,
  Star,
  Download,
  Share2,
  ShieldCheck,
  Tag,
  Eye,
  Plus,
  Sparkles,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  Clock,
  Layers,
  ThumbsUp,
  X,
  Send,
  Building,
  Lock,
  Globe,
} from 'lucide-react';
import {
  marketplaceApi,
  ISearchMarketplaceParams,
  IMarketplaceCategory,
} from '../../api/workflow-marketplace.api';
import {
  IMarketplaceTemplateSummary,
  IMarketplaceTemplateDetail,
  IMarketplaceReviewItem,
} from '@flowreach/shared';
import { workflowApi, IWorkflowListItem } from '../../api/workflow.api';

interface WorkflowMarketplaceViewProps {
  onOpenDesigner?: (workflowId: string) => void;
}

export const WorkflowMarketplaceView: React.FC<WorkflowMarketplaceViewProps> = ({
  onOpenDesigner,
}) => {
  // State
  const [templates, setTemplates] = useState<IMarketplaceTemplateSummary[]>([]);
  const [categories, setCategories] = useState<IMarketplaceCategory[]>([]);
  const [featuredTemplates, setFeaturedTemplates] = useState<IMarketplaceTemplateSummary[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<any>('POPULAR');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Detail Modal State
  const [selectedTemplate, setSelectedTemplate] = useState<IMarketplaceTemplateDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);
  const [reviews, setReviews] = useState<IMarketplaceReviewItem[]>([]);

  // Publish Modal State
  const [isPublishModalOpen, setIsPublishModalOpen] = useState<boolean>(false);
  const [myWorkflows, setMyWorkflows] = useState<IWorkflowListItem[]>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>('');
  const [pubName, setPubName] = useState<string>('');
  const [pubSummary, setPubSummary] = useState<string>('');
  const [pubDesc, setPubDesc] = useState<string>('');
  const [pubDept, setPubDept] = useState<string>('sales');
  const [pubCat, setPubCat] = useState<string>('general');
  const [pubVis, setPubVis] = useState<string>('PUBLIC');
  const [pubLicense, setPubLicense] = useState<string>('MIT_REUSABLE');
  const [isPublishing, setIsPublishing] = useState<boolean>(false);

  // Review Input State
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  // Import Action State
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);

  // Load Categories & Featured on Mount
  useEffect(() => {
    loadCategories();
    loadFeatured();
  }, []);

  // Reload Templates on Filter Change
  useEffect(() => {
    loadTemplates();
  }, [selectedDept, sortBy]);

  const loadCategories = async () => {
    try {
      const cats = await marketplaceApi.getCategories();
      setCategories(cats);
    } catch (err) {
      console.warn('Failed to load categories:', err);
    }
  };

  const loadFeatured = async () => {
    try {
      const res = await marketplaceApi.getFeatured();
      setFeaturedTemplates(res.featured || res.trending || []);
    } catch (err) {
      console.warn('Failed to load featured:', err);
    }
  };

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const params: ISearchMarketplaceParams = {
        query: searchQuery || undefined,
        department: selectedDept === 'ALL' ? undefined : selectedDept,
        sortBy,
        limit: 24,
      };
      const res = await marketplaceApi.searchTemplates(params);
      setTemplates(res.items || []);
    } catch (err) {
      console.warn('Failed to load templates:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadTemplates();
  };

  const openTemplateDetail = async (idOrSlug: string) => {
    setIsLoadingDetail(true);
    try {
      const [detail, reviewList] = await Promise.all([
        marketplaceApi.getTemplate(idOrSlug),
        marketplaceApi.listReviews(idOrSlug).catch(() => []),
      ]);
      setSelectedTemplate(detail);
      setReviews(reviewList);
    } catch (err) {
      console.error('Error fetching template detail:', err);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleImport = async (templateId: string) => {
    setIsImporting(true);
    try {
      const res = await marketplaceApi.importTemplate(templateId);
      setImportSuccessMsg(
        `Template imported successfully as "${res.templateName} (Draft)"! Ready to configure credentials and publish.`,
      );
      if (selectedTemplate) {
        setSelectedTemplate({
          ...selectedTemplate,
          totalImports: selectedTemplate.totalImports + 1,
        });
      }
    } catch (err: any) {
      alert(`Import failed: ${err?.message || 'Error importing template'}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleOpenPublishModal = async () => {
    setIsPublishModalOpen(true);
    try {
      const list = await workflowApi.listWorkflows();
      setMyWorkflows(list.items || []);
      if (list.items && list.items.length > 0) {
        setSelectedWorkflowId(list.items[0].id);
        setPubName(list.items[0].name);
        setPubDept(list.items[0].department);
        setPubCat(list.items[0].category);
      }
    } catch (err) {
      console.warn('Failed to list user workflows:', err);
    }
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkflowId) return;

    setIsPublishing(true);
    try {
      await marketplaceApi.publishTemplate({
        sourceWorkflowId: selectedWorkflowId,
        name: pubName,
        summary: pubSummary || 'Automated multi-step enterprise workflow blueprint.',
        description: pubDesc || pubSummary || 'Enterprise DAG workflow template ready for production deployment.',
        department: pubDept,
        category: pubCat,
        visibility: pubVis as any,
        licenseType: pubLicense,
        tags: [pubDept, pubCat],
      });
      alert('Template submitted successfully! Public submissions undergo automated security and moderation review.');
      setIsPublishModalOpen(false);
      loadTemplates();
    } catch (err: any) {
      alert(`Publishing failed: ${err?.message || 'Error submitting template'}`);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!selectedTemplate) return;
    setIsSubmittingReview(true);
    try {
      await marketplaceApi.submitReview(selectedTemplate.id, {
        rating: reviewRating,
        comment: reviewComment,
      });
      const updatedReviews = await marketplaceApi.listReviews(selectedTemplate.id);
      setReviews(updatedReviews);
      setReviewComment('');
      alert('Review posted successfully!');
    } catch (err: any) {
      alert(`Review submission failed: ${err?.message || 'Error posting review'}`);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleVoteHelpful = async (reviewId: string) => {
    try {
      await marketplaceApi.voteReviewHelpful(reviewId, true);
      if (selectedTemplate) {
        const updated = await marketplaceApi.listReviews(selectedTemplate.id);
        setReviews(updated);
      }
    } catch (err) {
      console.warn('Helpful vote failed:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Search Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-surface-900 via-surface-900 to-brand-950/40 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded bg-brand-500/20 text-brand-400">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold text-brand-400 uppercase tracking-wider">
                Enterprise Marketplace & Community Hub
              </span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Discover & Share Production Workflows
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl mt-1">
              Browse pre-configured, sanitized enterprise DAG blueprints across Sales, Finance, IT, and Customer Success.
              Import directly into your organization with zero secret leakage.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleOpenPublishModal}
              className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-600/30 flex items-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Workflow</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-6 flex flex-col md:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by workflow name, integration, industry or department..."
              className="w-full bg-surface-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
            />
          </form>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <span className="text-xs text-slate-400">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-surface-950 border border-slate-800 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-brand-500"
            >
              <option value="POPULAR">Most Popular</option>
              <option value="RATING">Highest Rated</option>
              <option value="RECENT">Newest Releases</option>
              <option value="FEATURED">Editor's Picks</option>
              <option value="NAME">Name (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Department Filter Pills */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          {['ALL', 'sales', 'finance', 'customer_success', 'it', 'marketing', 'hr'].map((dept) => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              className={`px-3 py-1.5 rounded-lg font-semibold uppercase tracking-wider transition-all shrink-0 ${
                selectedDept === dept
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'bg-surface-950/80 text-slate-400 hover:text-white border border-slate-800/80'
              }`}
            >
              {dept === 'customer_success' ? 'CS' : dept}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Curated / Featured Blueprints Carousel */}
      {featuredTemplates.length > 0 && selectedDept === 'ALL' && !searchQuery && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Verified Enterprise Blueprints</span>
            </h2>
            <span className="text-xs text-slate-400">Audited for security & sanitization</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredTemplates.slice(0, 4).map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => openTemplateDetail(tpl.id)}
                className="bg-surface-900 border border-slate-800 hover:border-brand-500/50 rounded-xl p-4 cursor-pointer transition-all hover:shadow-xl group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-500/10 text-brand-400 border border-brand-500/20 uppercase">
                      {tpl.department}
                    </span>
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{tpl.ratingAverage > 0 ? tpl.ratingAverage.toFixed(1) : '5.0'}</span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-white group-hover:text-brand-300 transition-colors line-clamp-1">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                    {tpl.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" />
                    {tpl.totalImports} imports
                  </span>
                  <span className="text-brand-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                    Preview →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Main Catalog Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-400" />
            <span>Community & Enterprise Catalog</span>
          </h2>
          <span className="text-xs text-slate-400">{templates.length} templates available</span>
        </div>

        {isLoading ? (
          <div className="bg-surface-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400 text-xs">
            Loading marketplace templates...
          </div>
        ) : templates.length === 0 ? (
          <div className="bg-surface-900 border border-slate-800 rounded-xl p-12 text-center">
            <ShoppingBag className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-white">No Templates Found</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              No templates match your active search and department filters. Try adjusting your search query or publish a new template.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="bg-surface-900 border border-slate-800 hover:border-slate-700 rounded-xl p-5 flex flex-col justify-between transition-all hover:shadow-lg"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 uppercase">
                        {tpl.department}
                      </span>
                      {tpl.isVerified && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          Verified
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">v{tpl.activeVersion}</span>
                  </div>

                  <h3 className="text-sm font-bold text-white line-clamp-1 mb-1">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                    {tpl.summary}
                  </p>

                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1 text-amber-400 font-semibold">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {tpl.ratingAverage > 0 ? tpl.ratingAverage.toFixed(1) : '5.0'}
                      <span className="text-slate-500 font-normal">({tpl.reviewCount})</span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      {tpl.totalImports} imports
                    </span>
                    <span>•</span>
                    <span className="text-slate-500">{tpl.authorName}</span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center gap-2">
                  <button
                    onClick={() => openTemplateDetail(tpl.id)}
                    className="flex-1 py-2 bg-surface-950 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    <span>Inspect</span>
                  </button>

                  <button
                    onClick={() => handleImport(tpl.id)}
                    disabled={isImporting}
                    className="flex-1 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-bold shadow-md shadow-brand-600/20 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Import</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Template Detail & Visual Graph Preview Modal */}
      {selectedTemplate && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-surface-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-500/20 text-brand-400 uppercase">
                    {selectedTemplate.department}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 uppercase">
                    {selectedTemplate.category}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">v{selectedTemplate.activeVersion}</span>
                </div>
                <h2 className="text-xl font-black text-white">{selectedTemplate.name}</h2>
                <p className="text-xs text-slate-400 mt-1">Published by {selectedTemplate.authorName} • License: {selectedTemplate.licenseType}</p>
              </div>

              <button
                onClick={() => setSelectedTemplate(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Description & Overview */}
            <div>
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Business Objective & Logic
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed bg-surface-950 p-4 rounded-xl border border-slate-800/80">
                {selectedTemplate.description}
              </p>
            </div>

            {/* Integrations & Complexity Badges */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-surface-950 border border-slate-800 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Complexity</span>
                <p className="text-white font-bold mt-0.5">{selectedTemplate.estimatedComplexity}</p>
              </div>
              <div className="bg-surface-950 border border-slate-800 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Total Imports</span>
                <p className="text-white font-bold mt-0.5">{selectedTemplate.totalImports} orgs</p>
              </div>
              <div className="bg-surface-950 border border-slate-800 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Average Rating</span>
                <p className="text-amber-400 font-bold mt-0.5 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {selectedTemplate.ratingAverage.toFixed(1)} / 5.0
                </p>
              </div>
              <div className="bg-surface-950 border border-slate-800 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Required Adapters</span>
                <p className="text-white font-bold mt-0.5">
                  {selectedTemplate.requiredIntegrations?.length > 0
                    ? selectedTemplate.requiredIntegrations.join(', ')
                    : 'None (Standard)'}
                </p>
              </div>
            </div>

            {/* Read-Only Workflow Graph Preview */}
            <div>
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Sanitized Workflow DAG Hierarchy (Read-Only Preview)</span>
                <span className="text-slate-500 font-normal">
                  {selectedTemplate.activeVersionSnapshot?.nodeCount || 0} Nodes
                </span>
              </h3>

              <div className="bg-surface-950 border border-slate-800 rounded-xl p-4 max-h-60 overflow-y-auto space-y-2">
                {selectedTemplate.activeVersionSnapshot?.graph?.nodes?.map((node: any, idx: number) => (
                  <div
                    key={node.id || idx}
                    className="flex items-center justify-between bg-surface-900 border border-slate-800/80 px-3 py-2 rounded-lg text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold text-[10px]">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-white">{node.label || node.name || node.nodeKey}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 uppercase font-mono">
                        {node.nodeType || node.type}
                      </span>
                    </div>
                    {node.requiresApproval && (
                      <span className="text-amber-400 text-[10px] font-semibold">HITL Approval</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Community Reviews Section */}
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                <span>Community Feedback & Reviews ({reviews.length})</span>
              </h3>

              {/* Review Input */}
              <div className="bg-surface-950 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">Leave a Review:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setReviewRating(star)}
                        className={`text-sm ${
                          star <= reviewRating ? 'text-amber-400' : 'text-slate-600'
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Write your feedback on this template..."
                    className="flex-1 bg-surface-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  />
                  <button
                    onClick={handleSubmitReview}
                    disabled={isSubmittingReview || !reviewComment.trim()}
                    className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" />
                    <span>Post</span>
                  </button>
                </div>
              </div>

              {/* Review Feed */}
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {reviews.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No reviews posted yet. Be the first to evaluate this blueprint.</p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="bg-surface-950 border border-slate-800/80 p-3 rounded-lg text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{rev.userName}</span>
                          {rev.isVerifiedImport && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              ✓ Verified Import
                            </span>
                          )}
                        </div>
                        <span className="text-amber-400 font-bold">{'★'.repeat(rev.rating)}</span>
                      </div>
                      <p className="text-slate-300 text-xs">{rev.comment}</p>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                        <span>{new Date(rev.createdAt).toLocaleDateString()}</span>
                        <button
                          onClick={() => handleVoteHelpful(rev.id)}
                          className="flex items-center gap-1 hover:text-brand-400 transition-colors"
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span>Helpful ({rev.helpfulCount})</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Modal Action Footer */}
            <div className="border-t border-slate-800 pt-4 flex items-center justify-between gap-4">
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Zero Secret Leakage Guarantee: Placeholders configured on import.</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedTemplate(null)}
                  className="px-4 py-2 bg-surface-950 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
                >
                  Close
                </button>

                <button
                  onClick={() => handleImport(selectedTemplate.id)}
                  disabled={isImporting}
                  className="px-5 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-600/30 flex items-center gap-1.5 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>{isImporting ? 'Importing...' : 'Import into My Workspace'}</span>
                </button>
              </div>
            </div>

            {importSuccessMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl text-xs text-emerald-300 flex items-center justify-between">
                <span>{importSuccessMsg}</span>
                <button
                  onClick={() => {
                    setSelectedTemplate(null);
                    setImportSuccessMsg(null);
                  }}
                  className="text-emerald-400 font-bold hover:underline"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Publish Template Wizard Modal */}
      {isPublishModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-brand-400" />
                <span>Publish Workflow to Marketplace</span>
              </h2>
              <button
                onClick={() => setIsPublishModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublishSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-medium mb-1">Select Source Workflow:</label>
                <select
                  value={selectedWorkflowId}
                  onChange={(e) => {
                    setSelectedWorkflowId(e.target.value);
                    const found = myWorkflows.find((w) => w.id === e.target.value);
                    if (found) {
                      setPubName(found.name);
                      setPubDept(found.department);
                      setPubCat(found.category);
                    }
                  }}
                  className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none focus:border-brand-500"
                >
                  {myWorkflows.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} (v{w.activeVersion})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Marketplace Title:</label>
                <input
                  type="text"
                  value={pubName}
                  onChange={(e) => setPubName(e.target.value)}
                  required
                  className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Summary (1-sentence overview):</label>
                <input
                  type="text"
                  value={pubSummary}
                  onChange={(e) => setPubSummary(e.target.value)}
                  required
                  placeholder="e.g. Scores incoming leads and routes to Director with Telegram alerts."
                  className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Department:</label>
                  <select
                    value={pubDept}
                    onChange={(e) => setPubDept(e.target.value)}
                    className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none focus:border-brand-500"
                  >
                    <option value="sales">Sales</option>
                    <option value="finance">Finance</option>
                    <option value="customer_success">Customer Success</option>
                    <option value="it">IT & SecOps</option>
                    <option value="marketing">Marketing</option>
                    <option value="hr">HR</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-medium mb-1">Visibility Scope:</label>
                  <select
                    value={pubVis}
                    onChange={(e) => setPubVis(e.target.value)}
                    className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none focus:border-brand-500"
                  >
                    <option value="PUBLIC">Public Community</option>
                    <option value="ORGANISATION">My Organization Only</option>
                    <option value="RESTRICTED">Restricted (Selective Share)</option>
                  </select>
                </div>
              </div>

              <div className="bg-surface-950 border border-slate-800/80 p-3 rounded-xl text-slate-400 space-y-1">
                <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Automated Sanitization Safeguards
                </span>
                <p className="text-[11px]">
                  FlowReach AI automatically strips API keys, tokens, and tenant credentials from your workflow DAG before publishing.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPublishModalOpen(false)}
                  className="px-4 py-2 bg-surface-950 hover:bg-slate-800 text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPublishing}
                  className="px-5 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-md shadow-brand-600/20"
                >
                  {isPublishing ? 'Submitting...' : 'Submit Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
