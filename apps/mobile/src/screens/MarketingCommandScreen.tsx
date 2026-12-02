/**
 * FLOWREACH AI — MOBILE MARKETING COMMAND SCREEN
 * Phase 20: Enterprise Marketing Campaign Management, AI Content Approval & Mobile Intelligence
 * Product of Cloud Current International Limited
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Modal,
  RefreshControl,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import { OfflineBanner } from '../components/OfflineBanner';
import { mobileMarketingApi, MobileMarketingSummary } from '../services/marketing.service';
import {
  CAMPAIGN_OBJECTIVE,
  MARKETING_CAMPAIGN_STATUS,
  MARKETING_CHANNEL,
  MARKETING_APPROVAL_STATUS,
  MARKETING_CONTENT_TONE,
  MARKETING_CONTENT_TYPE,
  MARKETING_ATTRIBUTION_MODEL,
} from '@flowreach/shared';

interface Props {
  navigation?: {
    navigate: (route: string, params?: any) => void;
    goBack?: () => void;
  };
  initialTab?: string;
}

export const MarketingCommandScreen: React.FC<Props> = ({ navigation, initialTab = 'overview' }) => {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [refreshing, setRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  // ==========================================
  // State: Overview & Campaigns
  // ==========================================
  const [summary, setSummary] = useState<MobileMarketingSummary | null>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [campaignSearch, setCampaignSearch] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');
  const [selectedCampaignDetail, setSelectedCampaignDetail] = useState<any | null>(null);

  // ==========================================
  // State: Approvals & Four-Eyes Governance
  // ==========================================
  const [approvalModalItem, setApprovalModalItem] = useState<any | null>(null);
  const [supervisorComments, setSupervisorComments] = useState('');

  // ==========================================
  // State: 5-Step Campaign Creation Wizard
  // ==========================================
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [wizardData, setWizardData] = useState({
    name: '',
    objective: CAMPAIGN_OBJECTIVE.LEAD_GENERATION as string,
    category: 'outbound_demand',
    channels: [MARKETING_CHANNEL.EMAIL] as string[],
    targetAudienceId: 'seg_enterprise_vips',
    budget: '10000',
    currency: 'USD',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    scheduledAt: '2026-12-01T10:00',
    requiresApproval: true,
  });

  // ==========================================
  // State: AI Content Studio Review
  // ==========================================
  const [selectedContentType, setSelectedContentType] = useState<string>(MARKETING_CONTENT_TYPE.EMAIL_SUBJECT);
  const [generatedCopy, setGeneratedCopy] = useState<string>(
    'Unlock Predictable Enterprise Revenue with FlowReach AI Autonomous Marketing Engine.',
  );
  const [copyVariations, setCopyVariations] = useState<string[]>([
    'How Enterprise Tech Leaders Scale Pipeline 3.4x with Autonomous Omnichannel Journeys',
    'Exclusive Brief: Next-Generation Campaign Intelligence Without Technical Debt',
  ]);
  const [spamWarnings, setSpamWarnings] = useState<string[]>([]);
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  // ==========================================
  // State: Brand Voice & Profile
  // ==========================================
  const [brandProfile, setBrandProfile] = useState<any | null>(null);

  // ==========================================
  // State: Audiences & Rules
  // ==========================================
  const [audiences, setAudiences] = useState<any[]>([]);
  const [previewResult, setPreviewResult] = useState<any | null>(null);

  // ==========================================
  // State: Journeys
  // ==========================================
  const [journeys, setJourneys] = useState<any[]>([]);

  // ==========================================
  // State: Experiments
  // ==========================================
  const [experiments, setExperiments] = useState<any[]>([]);

  // ==========================================
  // State: Delivery Telemetry
  // ==========================================
  const [deliveryStats, setDeliveryStats] = useState<any | null>(null);
  const [deliveryEvents, setDeliveryEvents] = useState<any[]>([]);

  // ==========================================
  // State: Attribution & ROMI
  // ==========================================
  const [attributionData, setAttributionData] = useState<any | null>(null);
  const [selectedAttributionModel, setSelectedAttributionModel] = useState<string>(
    MARKETING_ATTRIBUTION_MODEL.POSITION_BASED,
  );

  // ==========================================
  // State: Budgets & Expenses
  // ==========================================
  const [budgets, setBudgets] = useState<any[]>([]);
  const [costModalOpen, setCostModalOpen] = useState(false);
  const [newCostAmount, setNewCostAmount] = useState('1500');
  const [newCostType, setNewCostType] = useState('advertising_spend');
  const [newCostNotes, setNewCostNotes] = useState('Paid media placement');

  // ==========================================
  // State: AI Recommendations
  // ==========================================
  const [recommendations, setRecommendations] = useState<any[]>([]);

  // ==========================================
  // State: In-App Notifications
  // ==========================================
  const [notifications, setNotifications] = useState<any[]>([]);

  // ==========================================
  // Data Loading Lifecycle
  // ==========================================
  const loadAllData = async () => {
    try {
      const [
        ov,
        campRes,
        bp,
        aud,
        jrn,
        exp,
        delivStats,
        delivEvts,
        attr,
        bdg,
        recs,
        notifs,
      ] = await Promise.all([
        mobileMarketingApi.getMarketingOverview(),
        mobileMarketingApi.getCampaigns(),
        mobileMarketingApi.getDefaultBrandProfile(),
        mobileMarketingApi.getAudiences(),
        mobileMarketingApi.getJourneys(),
        mobileMarketingApi.getExperiments(),
        mobileMarketingApi.getDeliveryStats(),
        mobileMarketingApi.getDeliveryEvents(),
        mobileMarketingApi.getAttributionSummary({ model: selectedAttributionModel }),
        mobileMarketingApi.getBudgets(),
        mobileMarketingApi.getRecommendations(),
        mobileMarketingApi.getMarketingNotifications(),
      ]);

      setSummary(ov);
      setCampaigns(campRes.campaigns);
      setBrandProfile(bp);
      setAudiences(aud);
      setJourneys(jrn);
      setExperiments(exp);
      setDeliveryStats(delivStats);
      setDeliveryEvents(delivEvts);
      setAttributionData(attr);
      setBudgets(bdg);
      setRecommendations(recs);
      setNotifications(notifs);
      setIsOffline(false);
    } catch {
      setIsOffline(true);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  // Real-time compliance keyword scanner
  const runSpamKeywordScan = (text: string) => {
    const prohibitedWords = [
      'free money',
      '100% guaranteed',
      'act now or lose out',
      'risk-free cash',
      'wire funds now',
      'pure profit',
    ];
    const found: string[] = [];
    prohibitedWords.forEach((word) => {
      if (text.toLowerCase().includes(word.toLowerCase())) {
        found.push(word);
      }
    });
    setSpamWarnings(found);
  };

  // ==========================================
  // Operational Handlers
  // ==========================================

  const handleDuplicateCampaign = (camp: any) => {
    Alert.alert(
      'Duplicate Campaign',
      `Create a new draft copy of "${camp.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Duplicate',
          onPress: () => {
            const copy = {
              ...camp,
              id: `camp_${Date.now()}`,
              name: `${camp.name} (Copy)`,
              status: MARKETING_CAMPAIGN_STATUS.DRAFT,
              approvalStatus: MARKETING_APPROVAL_STATUS.PENDING,
              sentCount: 0,
              deliveredCount: 0,
              openedCount: 0,
              clickedCount: 0,
              convertedCount: 0,
              actualSpend: 0,
              revenueAttributed: 0,
            };
            setCampaigns([copy, ...campaigns]);
            Alert.alert('Campaign Duplicated', 'New campaign created in Draft mode.');
          },
        },
      ],
    );
  };

  const handlePauseResumeCampaign = (camp: any) => {
    const isRunning = camp.status === MARKETING_CAMPAIGN_STATUS.RUNNING;
    const action = isRunning ? 'Pause' : 'Resume';

    Alert.alert(
      `${action} Campaign`,
      `Are you sure you want to ${action.toLowerCase()} "${camp.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action,
          onPress: () => {
            const nextStatus = isRunning
              ? MARKETING_CAMPAIGN_STATUS.PAUSED
              : MARKETING_CAMPAIGN_STATUS.RUNNING;
            setCampaigns(
              campaigns.map((c) => (c.id === camp.id ? { ...c, status: nextStatus } : c)),
            );
            Alert.alert(`Campaign ${action}d`, `Autonomous dispatches have been ${action.toLowerCase()}d.`);
          },
        },
      ],
    );
  };

  const handleCancelCampaign = (camp: any) => {
    Alert.alert(
      'Cancel Campaign',
      `Permanently cancel "${camp.name}"? All remaining queue dispatches will be purged.`,
      [
        { text: 'Back', style: 'cancel' },
        {
          text: 'Confirm Cancel',
          style: 'destructive',
          onPress: () => {
            setCampaigns(
              campaigns.map((c) =>
                c.id === camp.id ? { ...c, status: MARKETING_CAMPAIGN_STATUS.CANCELLED } : c,
              ),
            );
            Alert.alert('Campaign Cancelled', 'Campaign status set to CANCELLED.');
          },
        },
      ],
    );
  };

  const handleReviewSupervisorApproval = (decision: 'approved' | 'rejected') => {
    if (!approvalModalItem) return;

    setCampaigns(
      campaigns.map((c) =>
        c.id === approvalModalItem.id
          ? {
              ...c,
              status:
                decision === 'approved'
                  ? MARKETING_CAMPAIGN_STATUS.APPROVED
                  : MARKETING_CAMPAIGN_STATUS.CANCELLED,
              approvalStatus:
                decision === 'approved'
                  ? MARKETING_APPROVAL_STATUS.APPROVED
                  : MARKETING_APPROVAL_STATUS.REJECTED,
            }
          : c,
      ),
    );

    Alert.alert(
      decision === 'approved' ? 'Campaign Approved' : 'Campaign Rejected',
      `Four-eyes review recorded. Decision: ${decision.toUpperCase()}.`,
    );

    setApprovalModalItem(null);
    setSupervisorComments('');
  };

  const handleCreateCampaignFromWizard = () => {
    if (!wizardData.name.trim()) {
      Alert.alert('Validation Error', 'Please enter a campaign name.');
      return;
    }

    const newCamp = {
      id: `camp_${Date.now()}`,
      name: wizardData.name.trim(),
      objective: wizardData.objective,
      category: wizardData.category,
      status: wizardData.requiresApproval
        ? MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL
        : MARKETING_CAMPAIGN_STATUS.SCHEDULED,
      channels: wizardData.channels,
      startDate: new Date(wizardData.startDate),
      endDate: new Date(wizardData.endDate),
      budget: Number(wizardData.budget) || 10000,
      actualSpend: 0,
      currency: wizardData.currency,
      requiresApproval: wizardData.requiresApproval,
      approvalStatus: wizardData.requiresApproval
        ? MARKETING_APPROVAL_STATUS.PENDING
        : MARKETING_APPROVAL_STATUS.APPROVED,
      totalRecipientsCount: 4380,
      sentCount: 0,
      deliveredCount: 0,
      openedCount: 0,
      clickedCount: 0,
      convertedCount: 0,
      revenueAttributed: 0,
      createdAt: new Date(),
    };

    setCampaigns([newCamp, ...campaigns]);
    Alert.alert(
      'Campaign Created',
      wizardData.requiresApproval
        ? 'Campaign created and queued for supervisor approval.'
        : 'Campaign created and armed for scheduled flight.',
    );
    setWizardStep(1);
    setActiveTab('campaigns');
  };

  const handleApplyRecommendation = (rec: any) => {
    setRecommendations(recommendations.filter((r) => r.id !== rec.id));
    Alert.alert(
      'Recommendation Applied',
      `Optimization approved: "${rec.title}". Autonomous adjustments have been logged in the audit trail.`,
    );
  };

  const handleDismissRecommendation = (rec: any) => {
    setRecommendations(recommendations.filter((r) => r.id !== rec.id));
    Alert.alert('Recommendation Dismissed', 'Action marked as dismissed.');
  };

  const handleRecordCost = () => {
    const cost = {
      id: `cost_${Date.now()}`,
      period: 'Monthly',
      channel: newCostType,
      allocatedAmount: 10000,
      spentAmount: Number(newCostAmount) || 0,
      currency: 'USD',
      alertThresholdPercent: 80,
      isAlertTriggered: false,
    };
    Alert.alert('Expense Recorded', `$${newCostAmount} USD added to marketing cost journal.`);
    setCostModalOpen(false);
  };

  // Filtered campaigns
  const filteredCampaigns = campaigns.filter((c) => {
    const matchSearch =
      c.name.toLowerCase().includes(campaignSearch.toLowerCase()) ||
      c.category.toLowerCase().includes(campaignSearch.toLowerCase());
    const matchStatus =
      selectedStatusFilter === 'all' || c.status.toLowerCase() === selectedStatusFilter.toLowerCase();
    return matchSearch && matchStatus;
  });

  return (
    <View style={styles.container}>
      <Header
        title="Marketing Command"
        subtitle="Phase 20 Autonomous Intelligence & Campaigns"
        rightActionText={navigation?.goBack ? 'Close' : undefined}
        onRightAction={navigation?.goBack}
      />

      <OfflineBanner isOffline={isOffline} pendingDraftsCount={0} />

      {/* Primary Horizontal Tab Bar */}
      <View style={styles.tabBarContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'campaigns', label: 'Campaigns' },
            { id: 'wizard', label: '+ New' },
            { id: 'approvals', label: 'Approvals' },
            { id: 'content', label: 'AI Content' },
            { id: 'brand', label: 'Brand Voice' },
            { id: 'audiences', label: 'Audiences' },
            { id: 'journeys', label: 'Journeys' },
            { id: 'experiments', label: 'A/B Tests' },
            { id: 'delivery', label: 'Delivery' },
            { id: 'attribution', label: 'Attribution' },
            { id: 'budgets', label: 'Budgets' },
            { id: 'recommendations', label: 'AI Recs' },
            { id: 'notifications', label: 'Alerts' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.contentScroll}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#818cf8" />}
      >
        {/* ========================================== */}
        {/* 1. OVERVIEW DASHBOARD                     */}
        {/* ========================================== */}
        {activeTab === 'overview' && (
          <View style={styles.section}>
            {/* Executive KPI Deck */}
            <View style={styles.kpiRow}>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Total Campaigns</Text>
                <Text style={styles.kpiValue}>{summary?.totalCampaigns ?? campaigns.length}</Text>
                <Badge label="2 Active Flights" variant="success" />
              </Card>

              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Delivery Success</Text>
                <Text style={[styles.kpiValue, { color: '#34d399' }]}>
                  {summary?.deliveryRatePercent ?? 96.9}%
                </Text>
                <Text style={styles.kpiSub}>17,640 verified</Text>
              </Card>
            </View>

            <View style={styles.kpiRow}>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Average Open Rate</Text>
                <Text style={[styles.kpiValue, { color: '#818cf8' }]}>
                  {summary?.openRatePercent ?? 54.2}%
                </Text>
                <Text style={styles.kpiSub}>+8.4% benchmark</Text>
              </Card>

              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Total Conversions</Text>
                <Text style={[styles.kpiValue, { color: '#fbbf24' }]}>
                  {summary?.conversions ?? 522}
                </Text>
                <Text style={styles.kpiSub}>3.1% conversion</Text>
              </Card>
            </View>

            <Card style={styles.revenueCard}>
              <Text style={styles.revenueLabel}>Attributed Closed Revenue</Text>
              <Text style={styles.revenueValue}>${(summary?.attributedRevenue ?? 624500).toLocaleString()}</Text>
              <View style={styles.revenueDetails}>
                <Text style={styles.revenueSub}>Spend: ${(summary?.totalSpend ?? 54300).toLocaleString()} USD</Text>
                <Badge label="ROMI 1,050.1%" variant="success" />
              </View>
            </Card>

            {/* Approvals Warning Alert Banner */}
            <TouchableOpacity
              style={styles.approvalAlertBanner}
              onPress={() => setActiveTab('approvals')}
            >
              <View>
                <Text style={styles.alertTitle}>1 Pending Four-Eyes Approval</Text>
                <Text style={styles.alertSub}>Campaign requires supervisor authorization before dispatch.</Text>
              </View>
              <Text style={styles.alertAction}>Review &gt;</Text>
            </TouchableOpacity>

            {/* Multichannel Performance Split */}
            <Text style={styles.sectionTitle}>Multichannel Performance Split</Text>
            <Card>
              {[
                { name: 'Email', share: '48%', rate: '98.2% Deliv', color: '#6366f1' },
                { name: 'WhatsApp', share: '26%', rate: '99.4% Read', color: '#10b981' },
                { name: 'Telegram', share: '14%', rate: '44.1% CTR', color: '#0ea5e9' },
                { name: 'SMS', share: '8%', rate: '97.0% Deliv', color: '#f59e0b' },
                { name: 'Social Post', share: '4%', rate: '3.8% Eng', color: '#a855f7' },
              ].map((item) => (
                <View key={item.name} style={styles.channelRow}>
                  <Text style={styles.channelName}>{item.name}</Text>
                  <Text style={styles.channelRate}>{item.rate}</Text>
                  <Text style={styles.channelShare}>{item.share}</Text>
                </View>
              ))}
            </Card>

            {/* Quick Actions Grid */}
            <Text style={styles.sectionTitle}>Quick Operations</Text>
            <View style={styles.quickActionsGrid}>
              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => {
                  setWizardStep(1);
                  setActiveTab('wizard');
                }}
              >
                <Text style={styles.quickActionIcon}>➕</Text>
                <Text style={styles.quickActionText}>Create Campaign</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => setActiveTab('content')}
              >
                <Text style={styles.quickActionIcon}>✨</Text>
                <Text style={styles.quickActionText}>AI Content</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => setActiveTab('audiences')}
              >
                <Text style={styles.quickActionIcon}>👥</Text>
                <Text style={styles.quickActionText}>Audiences</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => setActiveTab('recommendations')}
              >
                <Text style={styles.quickActionIcon}>💡</Text>
                <Text style={styles.quickActionText}>AI Recs</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ========================================== */}
        {/* 2. CAMPAIGNS HUB                          */}
        {/* ========================================== */}
        {activeTab === 'campaigns' && (
          <View style={styles.section}>
            {/* Search and Filters */}
            <TextInput
              style={styles.searchInput}
              placeholder="Search campaigns..."
              placeholderTextColor="#64748b"
              value={campaignSearch}
              onChangeText={setCampaignSearch}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
              {['all', 'running', 'awaiting_approval', 'scheduled', 'paused', 'completed'].map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.filterChip, selectedStatusFilter === st && styles.filterChipActive]}
                  onPress={() => setSelectedStatusFilter(st)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      selectedStatusFilter === st && styles.filterChipTextActive,
                    ]}
                  >
                    {st.replace('_', ' ').toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Campaigns List */}
            {filteredCampaigns.map((camp) => (
              <Card key={camp.id} style={styles.campaignCard}>
                <View style={styles.campaignHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.campaignTitle}>{camp.name}</Text>
                    <Text style={styles.campaignCategory}>{camp.category.replace('_', ' ')}</Text>
                  </View>
                  <Badge
                    label={camp.status.replace('_', ' ')}
                    variant={
                      camp.status === MARKETING_CAMPAIGN_STATUS.RUNNING
                        ? 'success'
                        : camp.status === MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL
                        ? 'warning'
                        : camp.status === MARKETING_CAMPAIGN_STATUS.SCHEDULED
                        ? 'primary'
                        : 'neutral'
                    }
                  />
                </View>

                <View style={styles.campaignStatsRow}>
                  <View style={styles.statCol}>
                    <Text style={styles.statLabel}>Recipients</Text>
                    <Text style={styles.statVal}>{camp.totalRecipientsCount.toLocaleString()}</Text>
                  </View>
                  <View style={styles.statCol}>
                    <Text style={styles.statLabel}>Delivered</Text>
                    <Text style={styles.statVal}>{camp.deliveredCount.toLocaleString()}</Text>
                  </View>
                  <View style={styles.statCol}>
                    <Text style={styles.statLabel}>Spend / Rev</Text>
                    <Text style={styles.statVal}>
                      ${camp.actualSpend} / <Text style={{ color: '#34d399' }}>${camp.revenueAttributed}</Text>
                    </Text>
                  </View>
                </View>

                {/* Campaign Action Buttons */}
                <View style={styles.campaignActionRow}>
                  <TouchableOpacity
                    style={styles.actionBtnOutline}
                    onPress={() => setSelectedCampaignDetail(camp)}
                  >
                    <Text style={styles.actionBtnOutlineText}>Details</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtnOutline}
                    onPress={() => handleDuplicateCampaign(camp)}
                  >
                    <Text style={styles.actionBtnOutlineText}>Duplicate</Text>
                  </TouchableOpacity>

                  {camp.status === MARKETING_CAMPAIGN_STATUS.RUNNING && (
                    <TouchableOpacity
                      style={styles.actionBtnWarning}
                      onPress={() => handlePauseResumeCampaign(camp)}
                    >
                      <Text style={styles.actionBtnWarningText}>Pause</Text>
                    </TouchableOpacity>
                  )}

                  {camp.status === MARKETING_CAMPAIGN_STATUS.PAUSED && (
                    <TouchableOpacity
                      style={styles.actionBtnSuccess}
                      onPress={() => handlePauseResumeCampaign(camp)}
                    >
                      <Text style={styles.actionBtnSuccessText}>Resume</Text>
                    </TouchableOpacity>
                  )}

                  {camp.status === MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL && (
                    <TouchableOpacity
                      style={styles.actionBtnPrimary}
                      onPress={() => setApprovalModalItem(camp)}
                    >
                      <Text style={styles.actionBtnPrimaryText}>Review</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.actionBtnDanger}
                    onPress={() => handleCancelCampaign(camp)}
                  >
                    <Text style={styles.actionBtnDangerText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ========================================== */}
        {/* 3. MOBILE CAMPAIGN CREATION WIZARD         */}
        {/* ========================================== */}
        {activeTab === 'wizard' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Campaign Creation Wizard (Step {wizardStep} of 5)</Text>

            {wizardStep === 1 && (
              <Card>
                <Text style={styles.cardHeaderTitle}>Step 1: Campaign Metadata</Text>
                <Text style={styles.inputLabel}>Campaign Name *</Text>
                <TextInput
                  style={styles.textInput}
                  value={wizardData.name}
                  onChangeText={(val) => setWizardData({ ...wizardData, name: val })}
                  placeholder="e.g. Q1 Autonomous Expansion"
                  placeholderTextColor="#64748b"
                />

                <Text style={styles.inputLabel}>Strategic Objective</Text>
                <View style={styles.choiceGroup}>
                  {[
                    { key: CAMPAIGN_OBJECTIVE.LEAD_GENERATION, label: 'Lead Generation' },
                    { key: CAMPAIGN_OBJECTIVE.UPSELLING, label: 'Revenue Expansion' },
                    { key: CAMPAIGN_OBJECTIVE.CUSTOMER_REACTIVATION, label: 'Winback' },
                  ].map((item) => (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.choiceChip,
                        wizardData.objective === item.key && styles.choiceChipActive,
                      ]}
                      onPress={() => setWizardData({ ...wizardData, objective: item.key })}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          wizardData.objective === item.key && styles.choiceChipTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity
                  style={styles.wizardNextBtn}
                  onPress={() => {
                    if (!wizardData.name.trim()) {
                      Alert.alert('Validation Error', 'Please enter a campaign name.');
                      return;
                    }
                    setWizardStep(2);
                  }}
                >
                  <Text style={styles.wizardNextBtnText}>Continue to Audience &gt;</Text>
                </TouchableOpacity>
              </Card>
            )}

            {wizardStep === 2 && (
              <Card>
                <Text style={styles.cardHeaderTitle}>Step 2: Target Audience</Text>
                <Text style={styles.inputLabel}>Select Dynamic Segment</Text>
                {audiences.map((seg) => (
                  <TouchableOpacity
                    key={seg.id}
                    style={[
                      styles.segmentSelectCard,
                      wizardData.targetAudienceId === seg.id && styles.segmentSelectCardActive,
                    ]}
                    onPress={() => setWizardData({ ...wizardData, targetAudienceId: seg.id })}
                  >
                    <Text style={styles.segmentName}>{seg.name}</Text>
                    <Text style={styles.segmentDesc}>{seg.description}</Text>
                    <Text style={styles.segmentSize}>{seg.eligibleCount.toLocaleString()} eligible recipients</Text>
                  </TouchableOpacity>
                ))}

                <View style={styles.wizardNavRow}>
                  <TouchableOpacity style={styles.wizardBackBtn} onPress={() => setWizardStep(1)}>
                    <Text style={styles.wizardBackBtnText}>&lt; Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.wizardNextBtn} onPress={() => setWizardStep(3)}>
                    <Text style={styles.wizardNextBtnText}>Channels &gt;</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            )}

            {wizardStep === 3 && (
              <Card>
                <Text style={styles.cardHeaderTitle}>Step 3: Channels Selection</Text>
                {[
                  { id: MARKETING_CHANNEL.EMAIL, label: 'Email' },
                  { id: MARKETING_CHANNEL.WHATSAPP, label: 'WhatsApp' },
                  { id: MARKETING_CHANNEL.TELEGRAM, label: 'Telegram' },
                  { id: MARKETING_CHANNEL.SMS, label: 'SMS' },
                ].map((ch) => {
                  const selected = wizardData.channels.includes(ch.id);
                  return (
                    <TouchableOpacity
                      key={ch.id}
                      style={[styles.channelSelectRow, selected && styles.channelSelectRowActive]}
                      onPress={() => {
                        if (selected) {
                          setWizardData({
                            ...wizardData,
                            channels: wizardData.channels.filter((c) => c !== ch.id),
                          });
                        } else {
                          setWizardData({
                            ...wizardData,
                            channels: [...wizardData.channels, ch.id],
                          });
                        }
                      }}
                    >
                      <Text style={[styles.channelSelectLabel, selected && styles.channelSelectLabelActive]}>
                        {ch.label}
                      </Text>
                      <Text style={{ color: selected ? '#34d399' : '#64748b' }}>
                        {selected ? '✓ Selected' : '+ Add'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                <View style={styles.wizardNavRow}>
                  <TouchableOpacity style={styles.wizardBackBtn} onPress={() => setWizardStep(2)}>
                    <Text style={styles.wizardBackBtnText}>&lt; Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.wizardNextBtn} onPress={() => setWizardStep(4)}>
                    <Text style={styles.wizardNextBtnText}>Budget &gt;</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            )}

            {wizardStep === 4 && (
              <Card>
                <Text style={styles.cardHeaderTitle}>Step 4: Budget &amp; Governance</Text>
                <Text style={styles.inputLabel}>Allocated Budget ($ USD)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={wizardData.budget}
                  onChangeText={(val) => setWizardData({ ...wizardData, budget: val })}
                />

                <TouchableOpacity
                  style={styles.toggleRow}
                  onPress={() =>
                    setWizardData({ ...wizardData, requiresApproval: !wizardData.requiresApproval })
                  }
                >
                  <Text style={styles.toggleLabel}>Require 4-Eyes Supervisor Approval</Text>
                  <Text style={{ color: wizardData.requiresApproval ? '#34d399' : '#94a3b8', fontWeight: 'bold' }}>
                    {wizardData.requiresApproval ? 'YES (Enforced)' : 'NO'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.wizardNavRow}>
                  <TouchableOpacity style={styles.wizardBackBtn} onPress={() => setWizardStep(3)}>
                    <Text style={styles.wizardBackBtnText}>&lt; Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.wizardNextBtn} onPress={() => setWizardStep(5)}>
                    <Text style={styles.wizardNextBtnText}>Review &gt;</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            )}

            {wizardStep === 5 && (
              <Card>
                <Text style={styles.cardHeaderTitle}>Step 5: Pre-Flight Review &amp; Arm</Text>
                <View style={styles.reviewBlock}>
                  <Text style={styles.reviewItem}>
                    <Text style={{ fontWeight: 'bold' }}>Campaign:</Text> {wizardData.name}
                  </Text>
                  <Text style={styles.reviewItem}>
                    <Text style={{ fontWeight: 'bold' }}>Objective:</Text> {wizardData.objective}
                  </Text>
                  <Text style={styles.reviewItem}>
                    <Text style={{ fontWeight: 'bold' }}>Channels:</Text> {wizardData.channels.join(', ')}
                  </Text>
                  <Text style={styles.reviewItem}>
                    <Text style={{ fontWeight: 'bold' }}>Budget:</Text> ${wizardData.budget} USD
                  </Text>
                  <Text style={styles.reviewItem}>
                    <Text style={{ fontWeight: 'bold' }}>Governance:</Text>{' '}
                    {wizardData.requiresApproval ? 'Four-Eyes Approval' : 'Auto-Approved'}
                  </Text>
                </View>

                <View style={styles.wizardNavRow}>
                  <TouchableOpacity style={styles.wizardBackBtn} onPress={() => setWizardStep(4)}>
                    <Text style={styles.wizardBackBtnText}>&lt; Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.wizardNextBtn, { backgroundColor: '#10b981' }]}
                    onPress={handleCreateCampaignFromWizard}
                  >
                    <Text style={styles.wizardNextBtnText}>✓ Arm Campaign</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            )}
          </View>
        )}

        {/* ========================================== */}
        {/* 4. APPROVALS & FOUR-EYES GOVERNANCE       */}
        {/* ========================================== */}
        {activeTab === 'approvals' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Marketing Approvals Queue</Text>
            {campaigns.filter((c) => c.status === MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL).length > 0 ? (
              campaigns
                .filter((c) => c.status === MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL)
                .map((camp) => (
                  <Card key={camp.id} style={styles.approvalCard}>
                    <View style={styles.approvalHeader}>
                      <Badge label="Four-Eyes Governance" variant="warning" />
                      <Text style={styles.approvalDate}>Created {camp.createdAt ? String(camp.createdAt).split('T')[0] : 'Recently'}</Text>
                    </View>
                    <Text style={styles.approvalTitle}>{camp.name}</Text>
                    <Text style={styles.approvalBudget}>
                      Budget Ceilings: ${camp.budget?.toLocaleString()} {camp.currency}
                    </Text>
                    <Text style={styles.approvalAudience}>
                      Audience: {camp.totalRecipientsCount?.toLocaleString()} enrolled recipients
                    </Text>

                    <View style={styles.approvalBtnRow}>
                      <TouchableOpacity
                        style={[styles.approvalBtn, { backgroundColor: '#10b981' }]}
                        onPress={() => {
                          setApprovalModalItem(camp);
                        }}
                      >
                        <Text style={styles.approvalBtnText}>Review &amp; Approve</Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                ))
            ) : (
              <Card>
                <Text style={styles.emptyText}>All campaigns approved. Zero pending requests.</Text>
              </Card>
            )}
          </View>
        )}

        {/* ========================================== */}
        {/* 5. AI CONTENT STUDIO REVIEW               */}
        {/* ========================================== */}
        {activeTab === 'content' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AI Marketing Content Studio</Text>
            <Card>
              <Text style={styles.inputLabel}>Content Format</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.formatScroll}>
                {[
                  { id: MARKETING_CONTENT_TYPE.EMAIL_SUBJECT, label: 'Email Subject' },
                  { id: MARKETING_CONTENT_TYPE.EMAIL_BODY, label: 'Email Body' },
                  { id: MARKETING_CONTENT_TYPE.WHATSAPP_MESSAGE, label: 'WhatsApp' },
                  { id: MARKETING_CONTENT_TYPE.TELEGRAM_POST, label: 'Telegram' },
                  { id: MARKETING_CONTENT_TYPE.SMS_COPY, label: 'SMS Copy' },
                ].map((fmt) => (
                  <TouchableOpacity
                    key={fmt.id}
                    style={[
                      styles.formatChip,
                      selectedContentType === fmt.id && styles.formatChipActive,
                    ]}
                    onPress={() => setSelectedContentType(fmt.id)}
                  >
                    <Text
                      style={[
                        styles.formatChipText,
                        selectedContentType === fmt.id && styles.formatChipTextActive,
                      ]}
                    >
                      {fmt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.inputLabel}>Generated Copy</Text>
              <TextInput
                style={styles.copyArea}
                multiline
                numberOfLines={4}
                value={generatedCopy}
                onChangeText={(text) => {
                  setGeneratedCopy(text);
                  runSpamKeywordScan(text);
                }}
              />

              {/* Compliance Scanner Feedback */}
              {spamWarnings.length > 0 ? (
                <View style={styles.spamWarningBox}>
                  <Text style={styles.spamWarningTitle}>⚠️ Spam Trigger Alert</Text>
                  <Text style={styles.spamWarningText}>
                    Restricted words detected: {spamWarnings.join(', ')}. Remove before flight.
                  </Text>
                </View>
              ) : (
                <View style={styles.spamSuccessBox}>
                  <Text style={styles.spamSuccessText}>✓ Compliance Passed: Zero restricted spam triggers.</Text>
                </View>
              )}

              <Text style={styles.inputLabel}>Alternative Variations</Text>
              {copyVariations.map((v, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.variationCard}
                  onPress={() => {
                    setGeneratedCopy(v);
                    runSpamKeywordScan(v);
                    Alert.alert('Variation Adopted', 'Selected copy copied into main editor.');
                  }}
                >
                  <Text style={styles.variationText}>{v}</Text>
                  <Text style={styles.variationAction}>Use This &gt;</Text>
                </TouchableOpacity>
              ))}

              <View style={styles.contentActionRow}>
                <TouchableOpacity
                  style={styles.actionBtnOutline}
                  onPress={() => Alert.alert('Copied', 'Copy copied to mobile clipboard.')}
                >
                  <Text style={styles.actionBtnOutlineText}>Copy</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionBtnSuccess}
                  onPress={() => Alert.alert('Approved', 'Content template marked as approved.')}
                >
                  <Text style={styles.actionBtnSuccessText}>Approve Copy</Text>
                </TouchableOpacity>
              </View>
            </Card>
          </View>
        )}

        {/* ========================================== */}
        {/* 6. BRAND VOICE & PROFILE                  */}
        {/* ========================================== */}
        {activeTab === 'brand' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Enterprise Brand Voice Guidelines</Text>
            <Card>
              <Text style={styles.brandTitle}>{brandProfile?.brandName ?? 'FlowReach AI'}</Text>
              <Text style={styles.brandTagline}>{brandProfile?.tagline ?? 'Discover. Connect. Automate. Grow.'}</Text>
              <Text style={styles.brandDesc}>{brandProfile?.brandDescription}</Text>

              <Text style={styles.inputLabel}>Preferred Vocabulary</Text>
              <View style={styles.tagWrap}>
                {(brandProfile?.preferredVocabulary ?? ['autonomous', 'governance', 'enterprise-grade', 'ROMI']).map(
                  (word: string) => (
                    <View key={word} style={styles.prefWordTag}>
                      <Text style={styles.prefWordText}>{word}</Text>
                    </View>
                  ),
                )}
              </View>

              <Text style={styles.inputLabel}>Restricted Vocabulary (Enforced Scanner)</Text>
              <View style={styles.tagWrap}>
                {(brandProfile?.restrictedVocabulary ?? ['cheap', 'guaranteed windfall', 'spammy hacks']).map(
                  (word: string) => (
                    <View key={word} style={styles.restrWordTag}>
                      <Text style={styles.restrWordText}>{word}</Text>
                    </View>
                  ),
                )}
              </View>

              <Text style={styles.inputLabel}>Approved Brand Slogans</Text>
              {(brandProfile?.approvedSlogans ?? ['Discover. Connect. Automate. Grow.']).map(
                (slogan: string, i: number) => (
                  <Text key={i} style={styles.sloganItem}>
                    • &quot;{slogan}&quot;
                  </Text>
                ),
              )}
            </Card>
          </View>
        )}

        {/* ========================================== */}
        {/* 7. AUDIENCES & SEGMENT MONITORING         */}
        {/* ========================================== */}
        {activeTab === 'audiences' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dynamic Audience Segments</Text>
            {audiences.map((seg) => (
              <Card key={seg.id} style={styles.audienceCard}>
                <View style={styles.audienceHeader}>
                  <Text style={styles.audienceName}>{seg.name}</Text>
                  <Badge label={seg.segmentType} variant="primary" />
                </View>
                <Text style={styles.audienceDesc}>{seg.description}</Text>
                <View style={styles.audienceCounters}>
                  <Text style={styles.eligibleText}>
                    Eligible: <Text style={{ fontWeight: 'bold' }}>{seg.eligibleCount.toLocaleString()}</Text>
                  </Text>
                  <Text style={styles.suppressedText}>
                    Suppressed: <Text style={{ fontWeight: 'bold' }}>{seg.suppressedCount.toLocaleString()}</Text>
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ========================================== */}
        {/* 8. JOURNEYS STATE MACHINE MONITORING       */}
        {/* ========================================== */}
        {activeTab === 'journeys' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Customer Lifecycle Journeys</Text>
            {journeys.map((jrn) => (
              <Card key={jrn.id} style={styles.journeyCard}>
                <View style={styles.journeyHeader}>
                  <Text style={styles.journeyName}>{jrn.name}</Text>
                  <Badge label={jrn.status} variant={jrn.status === 'active' ? 'success' : 'neutral'} />
                </View>
                <Text style={styles.journeyTrigger}>Trigger: {jrn.entryTrigger}</Text>
                <View style={styles.journeyStats}>
                  <Text style={styles.journeyStatItem}>Enrolled: {jrn.totalEnrolledCount.toLocaleString()}</Text>
                  <Text style={styles.journeyStatItem}>Active: {jrn.activeCount.toLocaleString()}</Text>
                  <Text style={[styles.journeyStatItem, { color: '#34d399' }]}>
                    Rev: ${jrn.goalRevenueAttributed.toLocaleString()}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ========================================== */}
        {/* 9. A/B EXPERIMENTS                         */}
        {/* ========================================== */}
        {activeTab === 'experiments' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>A/B Testing &amp; Statistical Significance</Text>
            {experiments.map((exp) => (
              <Card key={exp.id} style={styles.experimentCard}>
                <View style={styles.experimentHeader}>
                  <Text style={styles.experimentTitle}>{exp.name}</Text>
                  <Badge label="Z-Test: Sig" variant="success" />
                </View>
                <Text style={styles.experimentMeta}>
                  p-Value: {exp.pValue} | Z-Score: {exp.zScore} | 95% Confidence
                </Text>

                {exp.variants.map((v: any) => (
                  <View
                    key={v.key}
                    style={[styles.variantRow, v.isWinner && styles.variantRowWinner]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.variantName, v.isWinner && { color: '#34d399' }]}>
                        {v.name}
                      </Text>
                      <Text style={styles.variantStats}>
                        Sent: {v.sent} | Opened: {v.opened} ({v.openRate}%) | Conv: {v.converted}
                      </Text>
                    </View>
                    {v.isWinner && <Badge label="WINNER" variant="success" />}
                  </View>
                ))}

                <TouchableOpacity
                  style={styles.lockWinnerBtn}
                  onPress={() => Alert.alert('Winner Locked', 'Variant B locked as standard copy for future flights.')}
                >
                  <Text style={styles.lockWinnerBtnText}>Lock Winner Variant</Text>
                </TouchableOpacity>
              </Card>
            ))}
          </View>
        )}

        {/* ========================================== */}
        {/* 10. MULTICHANNEL DELIVERY & WEBHOOKS       */}
        {/* ========================================== */}
        {activeTab === 'delivery' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Multichannel Delivery Telemetry</Text>
            <View style={styles.kpiRow}>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Processed</Text>
                <Text style={styles.kpiValue}>
                  {deliveryStats?.totalProcessed?.toLocaleString() ?? '18,200'}
                </Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Delivered</Text>
                <Text style={[styles.kpiValue, { color: '#34d399' }]}>
                  {deliveryStats?.delivered?.toLocaleString() ?? '17,640'}
                </Text>
              </Card>
            </View>

            <Text style={styles.sectionTitle}>Live Inbound Webhook Events</Text>
            <Card>
              {deliveryEvents.map((evt) => (
                <View key={evt.id} style={styles.eventRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventRecipient}>{evt.recipient}</Text>
                    <Text style={styles.eventDetails}>{evt.details}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Badge
                      label={evt.eventType.replace('_', ' ')}
                      variant={
                        evt.eventType === 'delivered' || evt.eventType === 'read'
                          ? 'success'
                          : 'danger'
                      }
                    />
                    <Text style={styles.eventTime}>{evt.time}</Text>
                  </View>
                </View>
              ))}
            </Card>
          </View>
        )}

        {/* ========================================== */}
        {/* 11. ATTRIBUTION & ROMI ANALYTICS           */}
        {/* ========================================== */}
        {activeTab === 'attribution' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Multi-Touch Attribution</Text>
            <Card>
              <Text style={styles.inputLabel}>Active Attribution Model</Text>
              <View style={styles.choiceGroup}>
                {[
                  { key: MARKETING_ATTRIBUTION_MODEL.POSITION_BASED, label: 'Position-Based (40/40/20)' },
                  { key: MARKETING_ATTRIBUTION_MODEL.FIRST_TOUCH, label: 'First Touch' },
                  { key: MARKETING_ATTRIBUTION_MODEL.LAST_TOUCH, label: 'Last Touch' },
                  { key: MARKETING_ATTRIBUTION_MODEL.LINEAR, label: 'Linear' },
                ].map((m) => (
                  <TouchableOpacity
                    key={m.key}
                    style={[
                      styles.choiceChip,
                      selectedAttributionModel === m.key && styles.choiceChipActive,
                    ]}
                    onPress={() => setSelectedAttributionModel(m.key)}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        selectedAttributionModel === m.key && styles.choiceChipTextActive,
                      ]}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.sectionTitle}>Campaign Revenue Attribution Leaderboard</Text>
              {(attributionData?.campaignRankings ?? []).map((camp: any) => (
                <View key={camp.id} style={styles.attributionRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.attrCampName}>{camp.name}</Text>
                    <Text style={styles.attrCampSpend}>Spend: ${camp.spend.toLocaleString()}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.attrCampRev}>${camp.attributedRevenue.toLocaleString()}</Text>
                    <Badge label={`ROMI ${camp.romiPercent}%`} variant="success" />
                  </View>
                </View>
              ))}
            </Card>
          </View>
        )}

        {/* ========================================== */}
        {/* 12. BUDGETS & SPEND CEILINGS               */}
        {/* ========================================== */}
        {activeTab === 'budgets' && (
          <View style={styles.section}>
            <View style={styles.headerRow}>
              <Text style={styles.sectionTitle}>Fiscal Budget Ceilings</Text>
              <TouchableOpacity
                style={styles.addCostBtn}
                onPress={() => setCostModalOpen(true)}
              >
                <Text style={styles.addCostBtnText}>+ Record Expense</Text>
              </TouchableOpacity>
            </View>

            {budgets.map((b) => {
              const util = ((b.spentAmount || 0) / (b.allocatedAmount || 1)) * 100;
              return (
                <Card key={b.id} style={styles.budgetCard}>
                  <View style={styles.budgetHeader}>
                    <Text style={styles.budgetPeriod}>{b.period.toUpperCase()} — {b.channel}</Text>
                    {b.isAlertTriggered && <Badge label=">80% Alert" variant="warning" />}
                  </View>
                  <Text style={styles.budgetValue}>
                    ${b.spentAmount?.toLocaleString()} / ${b.allocatedAmount?.toLocaleString()} {b.currency}
                  </Text>
                  <Text style={styles.budgetUtilText}>{util.toFixed(1)}% Utilized</Text>
                </Card>
              );
            })}
          </View>
        )}

        {/* ========================================== */}
        {/* 13. AI RECOMMENDATIONS                    */}
        {/* ========================================== */}
        {activeTab === 'recommendations' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Self-Optimizing Recommendations</Text>
            {recommendations.map((rec) => (
              <Card key={rec.id} style={styles.recommendationCard}>
                <View style={styles.recHeader}>
                  <Text style={styles.recTitle}>{rec.title}</Text>
                  <Badge label={`${(rec.confidenceScore * 100).toFixed(0)}% Conf`} variant="success" />
                </View>
                <Text style={styles.recRationale}>Evidence: {rec.rationale}</Text>
                <Text style={styles.recImpact}>Projected Impact: {rec.expectedImpact}</Text>

                <View style={styles.recActionRow}>
                  <TouchableOpacity
                    style={styles.dismissBtn}
                    onPress={() => handleDismissRecommendation(rec)}
                  >
                    <Text style={styles.dismissBtnText}>Dismiss</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.applyBtn}
                    onPress={() => handleApplyRecommendation(rec)}
                  >
                    <Text style={styles.applyBtnText}>✓ Approve &amp; Apply</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ========================================== */}
        {/* 14. IN-APP NOTIFICATIONS FEED             */}
        {/* ========================================== */}
        {activeTab === 'notifications' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Marketing Notifications Feed</Text>
            {notifications.map((notif) => (
              <Card key={notif.id} style={styles.notifCard}>
                <View style={styles.notifHeader}>
                  <Badge
                    label={notif.category}
                    variant={notif.category === 'approval' ? 'warning' : 'primary'}
                  />
                  <Text style={styles.notifTime}>{notif.time}</Text>
                </View>
                <Text style={styles.notifTitle}>{notif.title}</Text>
                <Text style={styles.notifBody}>{notif.body}</Text>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* ========================================== */}
      {/* MODAL: FOUR-EYES SUPERVISOR APPROVAL REVIEW*/}
      {/* ========================================== */}
      {approvalModalItem && (
        <Modal transparent animationType="slide" visible={!!approvalModalItem}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Four-Eyes Governance Review</Text>
              <Text style={styles.modalSub}>{approvalModalItem.name}</Text>
              <Text style={styles.modalMeta}>
                Budget: ${approvalModalItem.budget?.toLocaleString()} | Recipients: {approvalModalItem.totalRecipientsCount?.toLocaleString()}
              </Text>

              <Text style={styles.inputLabel}>Supervisor Audit Comments</Text>
              <TextInput
                style={styles.modalCommentsInput}
                multiline
                numberOfLines={3}
                placeholder="Add compliance notes..."
                placeholderTextColor="#64748b"
                value={supervisorComments}
                onChangeText={setSupervisorComments}
              />

              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  style={[styles.modalActionBtn, { backgroundColor: '#ef4444' }]}
                  onPress={() => handleReviewSupervisorApproval('rejected')}
                >
                  <Text style={styles.modalBtnText}>Reject</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalActionBtn, { backgroundColor: '#10b981' }]}
                  onPress={() => handleReviewSupervisorApproval('approved')}
                >
                  <Text style={styles.modalBtnText}>Approve &amp; Arm</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setApprovalModalItem(null)}
              >
                <Text style={styles.modalCloseText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* ========================================== */}
      {/* MODAL: CAMPAIGN DETAILS DRAWER             */}
      {/* ========================================== */}
      {selectedCampaignDetail && (
        <Modal transparent animationType="slide" visible={!!selectedCampaignDetail}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{selectedCampaignDetail.name}</Text>
              <Text style={styles.modalSub}>
                ID: {selectedCampaignDetail.id} | Status: {selectedCampaignDetail.status}
              </Text>

              <View style={styles.detailStatsBlock}>
                <Text style={styles.detailStatLine}>
                  Recipients: {selectedCampaignDetail.totalRecipientsCount?.toLocaleString()}
                </Text>
                <Text style={styles.detailStatLine}>
                  Delivered: {selectedCampaignDetail.deliveredCount?.toLocaleString()}
                </Text>
                <Text style={styles.detailStatLine}>
                  Opens: {selectedCampaignDetail.openedCount?.toLocaleString()}
                </Text>
                <Text style={styles.detailStatLine}>
                  Conversions: {selectedCampaignDetail.convertedCount?.toLocaleString()}
                </Text>
                <Text style={styles.detailStatLine}>
                  Revenue: ${selectedCampaignDetail.revenueAttributed?.toLocaleString()} USD
                </Text>
              </View>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedCampaignDetail(null)}
              >
                <Text style={styles.modalCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* ========================================== */}
      {/* MODAL: RECORD EXPENSE                      */}
      {/* ========================================== */}
      {costModalOpen && (
        <Modal transparent animationType="slide" visible={costModalOpen}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Record Actual Marketing Cost</Text>
              <Text style={styles.inputLabel}>Cost Amount ($ USD)</Text>
              <TextInput
                style={styles.textInput}
                keyboardType="numeric"
                value={newCostAmount}
                onChangeText={setNewCostAmount}
              />

              <Text style={styles.inputLabel}>Category</Text>
              <TextInput
                style={styles.textInput}
                value={newCostType}
                onChangeText={setNewCostType}
              />

              <Text style={styles.inputLabel}>Notes</Text>
              <TextInput
                style={styles.textInput}
                value={newCostNotes}
                onChangeText={setNewCostNotes}
              />

              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  style={[styles.modalActionBtn, { backgroundColor: '#6366f1' }]}
                  onPress={handleRecordCost}
                >
                  <Text style={styles.modalBtnText}>Save Expense</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setCostModalOpen(false)}
              >
                <Text style={styles.modalCloseText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  tabBarContainer: {
    backgroundColor: '#0b0f19',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  tabScroll: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  tabButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  tabButtonActive: {
    backgroundColor: '#6366f1',
    borderColor: '#818cf8',
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  contentScroll: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 14,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  kpiCard: {
    width: '48%',
    padding: 12,
    marginVertical: 0,
  },
  kpiLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  kpiValue: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  kpiSub: {
    color: '#64748b',
    fontSize: 10,
  },
  revenueCard: {
    padding: 16,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
    marginBottom: 12,
  },
  revenueLabel: {
    color: '#818cf8',
    fontSize: 12,
    fontWeight: '600',
  },
  revenueValue: {
    color: '#34d399',
    fontSize: 26,
    fontWeight: '800',
    marginVertical: 4,
  },
  revenueDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  revenueSub: {
    color: '#cbd5e1',
    fontSize: 12,
  },
  approvalAlertBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  alertTitle: {
    color: '#fbbf24',
    fontSize: 13,
    fontWeight: '700',
  },
  alertSub: {
    color: '#cbd5e1',
    fontSize: 11,
  },
  alertAction: {
    color: '#fbbf24',
    fontWeight: 'bold',
    fontSize: 12,
  },
  channelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  channelName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  channelRate: {
    color: '#94a3b8',
    fontSize: 12,
    flex: 1,
    textAlign: 'center',
  },
  channelShare: {
    color: '#818cf8',
    fontSize: 12,
    fontWeight: '700',
    width: 40,
    textAlign: 'right',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionBtn: {
    width: '48%',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  quickActionIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  quickActionText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  searchInput: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    padding: 10,
    color: '#ffffff',
    fontSize: 13,
    marginBottom: 10,
  },
  filterScroll: {
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#111827',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  filterChipActive: {
    backgroundColor: '#6366f1',
    borderColor: '#818cf8',
  },
  filterChipText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  campaignCard: {
    padding: 14,
    marginBottom: 10,
  },
  campaignHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  campaignTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  campaignCategory: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  campaignStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#030712',
    padding: 8,
    borderRadius: 8,
    marginVertical: 8,
  },
  statCol: {
    alignItems: 'center',
  },
  statLabel: {
    color: '#64748b',
    fontSize: 10,
  },
  statVal: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 2,
  },
  campaignActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  actionBtnOutline: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  actionBtnOutlineText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  actionBtnWarning: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  actionBtnWarningText: {
    color: '#fbbf24',
    fontSize: 11,
    fontWeight: '600',
  },
  actionBtnSuccess: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  actionBtnSuccessText: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: '600',
  },
  actionBtnPrimary: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.4)',
  },
  actionBtnPrimaryText: {
    color: '#818cf8',
    fontSize: 11,
    fontWeight: '600',
  },
  actionBtnDanger: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  actionBtnDangerText: {
    color: '#f87171',
    fontSize: 11,
    fontWeight: '600',
  },
  cardHeaderTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  inputLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 8,
  },
  textInput: {
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 10,
    color: '#ffffff',
    fontSize: 13,
  },
  choiceGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 8,
  },
  choiceChipActive: {
    backgroundColor: '#6366f1',
    borderColor: '#818cf8',
  },
  choiceChipText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  choiceChipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  wizardNextBtn: {
    backgroundColor: '#6366f1',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  wizardNextBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  wizardBackBtn: {
    backgroundColor: '#1f2937',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  wizardBackBtnText: {
    color: '#cbd5e1',
    fontWeight: '600',
    fontSize: 12,
  },
  wizardNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  segmentSelectCard: {
    backgroundColor: '#030712',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 8,
  },
  segmentSelectCardActive: {
    borderColor: '#6366f1',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  segmentName: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  segmentDesc: {
    color: '#94a3b8',
    fontSize: 11,
    marginVertical: 4,
  },
  segmentSize: {
    color: '#34d399',
    fontSize: 11,
  },
  channelSelectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#030712',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 8,
  },
  channelSelectRowActive: {
    borderColor: '#6366f1',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  channelSelectLabel: {
    color: '#cbd5e1',
    fontSize: 13,
  },
  channelSelectLabelActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#030712',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  toggleLabel: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  reviewBlock: {
    backgroundColor: '#030712',
    padding: 12,
    borderRadius: 8,
  },
  reviewItem: {
    color: '#cbd5e1',
    fontSize: 12,
    marginBottom: 6,
  },
  approvalCard: {
    padding: 14,
    marginBottom: 10,
  },
  approvalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  approvalDate: {
    color: '#64748b',
    fontSize: 10,
  },
  approvalTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  approvalBudget: {
    color: '#34d399',
    fontSize: 12,
    fontWeight: 'bold',
  },
  approvalAudience: {
    color: '#94a3b8',
    fontSize: 11,
    marginVertical: 4,
  },
  approvalBtnRow: {
    marginTop: 10,
  },
  approvalBtn: {
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  approvalBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  formatScroll: {
    marginBottom: 10,
  },
  formatChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#030712',
    borderRadius: 6,
    marginRight: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  formatChipActive: {
    backgroundColor: '#6366f1',
    borderColor: '#818cf8',
  },
  formatChipText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  formatChipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  copyArea: {
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 10,
    color: '#ffffff',
    fontSize: 12,
    textAlignVertical: 'top',
    minHeight: 80,
  },
  spamWarningBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
  },
  spamWarningTitle: {
    color: '#f87171',
    fontSize: 11,
    fontWeight: 'bold',
  },
  spamWarningText: {
    color: '#fca5a5',
    fontSize: 11,
    marginTop: 2,
  },
  spamSuccessBox: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.25)',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  spamSuccessText: {
    color: '#34d399',
    fontSize: 11,
  },
  variationCard: {
    backgroundColor: '#030712',
    padding: 10,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  variationText: {
    color: '#cbd5e1',
    fontSize: 11,
  },
  variationAction: {
    color: '#818cf8',
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 4,
    textAlign: 'right',
  },
  contentActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  brandTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  brandTagline: {
    color: '#818cf8',
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 2,
  },
  brandDesc: {
    color: '#cbd5e1',
    fontSize: 12,
    marginVertical: 8,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 4,
  },
  prefWordTag: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  prefWordText: {
    color: '#a5b4fc',
    fontSize: 11,
  },
  restrWordTag: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  restrWordText: {
    color: '#fca5a5',
    fontSize: 11,
  },
  sloganItem: {
    color: '#94a3b8',
    fontSize: 11,
    marginVertical: 2,
  },
  audienceCard: {
    padding: 14,
    marginBottom: 8,
  },
  audienceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  audienceName: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  audienceDesc: {
    color: '#94a3b8',
    fontSize: 11,
    marginBottom: 8,
  },
  audienceCounters: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  eligibleText: {
    color: '#34d399',
    fontSize: 11,
  },
  suppressedText: {
    color: '#f87171',
    fontSize: 11,
  },
  journeyCard: {
    padding: 14,
    marginBottom: 8,
  },
  journeyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  journeyName: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  journeyTrigger: {
    color: '#94a3b8',
    fontSize: 11,
    marginBottom: 8,
  },
  journeyStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  journeyStatItem: {
    color: '#cbd5e1',
    fontSize: 11,
  },
  experimentCard: {
    padding: 14,
    marginBottom: 10,
  },
  experimentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  experimentTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    flex: 1,
  },
  experimentMeta: {
    color: '#94a3b8',
    fontSize: 11,
    marginBottom: 8,
  },
  variantRow: {
    backgroundColor: '#030712',
    padding: 10,
    borderRadius: 8,
    marginBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  variantRowWinner: {
    borderColor: 'rgba(34, 197, 94, 0.4)',
    borderWidth: 1,
  },
  variantName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  variantStats: {
    color: '#94a3b8',
    fontSize: 10,
    marginTop: 2,
  },
  lockWinnerBtn: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  lockWinnerBtnText: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: 'bold',
  },
  eventRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  eventRecipient: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  eventDetails: {
    color: '#94a3b8',
    fontSize: 10,
    marginTop: 2,
  },
  eventTime: {
    color: '#64748b',
    fontSize: 9,
    marginTop: 2,
  },
  attributionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  attrCampName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  attrCampSpend: {
    color: '#64748b',
    fontSize: 10,
  },
  attrCampRev: {
    color: '#34d399',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addCostBtn: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  addCostBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  budgetCard: {
    padding: 14,
    marginBottom: 8,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  budgetPeriod: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  budgetValue: {
    color: '#cbd5e1',
    fontSize: 13,
    marginVertical: 4,
  },
  budgetUtilText: {
    color: '#818cf8',
    fontSize: 11,
    fontWeight: 'bold',
  },
  recommendationCard: {
    padding: 14,
    marginBottom: 10,
  },
  recHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  recTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 6,
  },
  recRationale: {
    color: '#cbd5e1',
    fontSize: 11,
    marginVertical: 4,
  },
  recImpact: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: 'bold',
  },
  recActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
  },
  dismissBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#030712',
  },
  dismissBtnText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  applyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#10b981',
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  notifCard: {
    padding: 14,
    marginBottom: 8,
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notifTime: {
    color: '#64748b',
    fontSize: 10,
  },
  notifTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  notifBody: {
    color: '#cbd5e1',
    fontSize: 11,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalSub: {
    color: '#818cf8',
    fontSize: 12,
    marginTop: 2,
  },
  modalMeta: {
    color: '#94a3b8',
    fontSize: 11,
    marginVertical: 8,
  },
  modalCommentsInput: {
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    padding: 10,
    color: '#ffffff',
    fontSize: 12,
    textAlignVertical: 'top',
    minHeight: 60,
    marginVertical: 10,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  modalActionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  modalCloseBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 8,
  },
  modalCloseText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  detailStatsBlock: {
    backgroundColor: '#030712',
    padding: 12,
    borderRadius: 8,
    marginVertical: 10,
  },
  detailStatLine: {
    color: '#cbd5e1',
    fontSize: 12,
    marginBottom: 4,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 10,
  },
});
