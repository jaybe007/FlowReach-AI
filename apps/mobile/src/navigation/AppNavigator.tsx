import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { useMobileAuth } from '../context/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { CrmLeadsScreen } from '../screens/CrmLeadsScreen';
import { LeadDetailScreen } from '../screens/LeadDetailScreen';
import { ApprovalCenterScreen } from '../screens/ApprovalCenterScreen';
import { SalesPipelineScreen } from '../screens/SalesPipelineScreen';
import { AiAgentsScreen } from '../screens/AiAgentsScreen';
import { CampaignsScreen } from '../screens/CampaignsScreen';
import { UnifiedInboxScreen } from '../screens/UnifiedInboxScreen';
import { CustomerSuccessScreen } from '../screens/CustomerSuccessScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { ProfileOrgScreen } from '../screens/ProfileOrgScreen';
import { IntelligenceScreen } from '../screens/IntelligenceScreen';
import { RevenueCommandScreen } from '../screens/RevenueCommandScreen';
import { IntegrationHubScreen } from '../screens/IntegrationHubScreen';
import { TenantSwitcherScreen } from '../screens/TenantSwitcherScreen';
import { SupportHelpdeskScreen } from '../screens/SupportHelpdeskScreen';
import { MarketingCommandScreen } from '../screens/MarketingCommandScreen';
import { MarketingOverviewScreen } from '../screens/MarketingOverviewScreen';
import { MarketingCampaignsScreen } from '../screens/MarketingCampaignsScreen';
import { MarketingApprovalsScreen } from '../screens/MarketingApprovalsScreen';
import { MarketingAiContentScreen } from '../screens/MarketingAiContentScreen';
import { MarketingNotificationCenterScreen } from '../screens/MarketingNotificationCenterScreen';
import { AiWorkflowScreen } from '../screens/AiWorkflowScreen';
import { WorkflowDashboardScreen } from '../screens/WorkflowDashboardScreen';
import { WorkflowCatalogScreen } from '../screens/WorkflowCatalogScreen';
import { WorkflowDetailScreen } from '../screens/WorkflowDetailScreen';
import { WorkflowViewerScreen } from '../screens/WorkflowViewerScreen';
import { WorkflowApprovalCenterScreen } from '../screens/WorkflowApprovalCenterScreen';
import { WorkflowExecutionMonitorScreen } from '../screens/WorkflowExecutionMonitorScreen';
import { WorkflowTemplatesScreen } from '../screens/WorkflowTemplatesScreen';
import { WorkflowMarketplaceScreen } from '../screens/WorkflowMarketplaceScreen';
import { WorkflowMarketplaceDetailScreen } from '../screens/WorkflowMarketplaceDetailScreen';
import { WorkflowAnalyticsScreen } from '../screens/WorkflowAnalyticsScreen';
import { WorkflowVersionsScreen } from '../screens/WorkflowVersionsScreen';

type TabRoute = 'Dashboard' | 'CrmLeads' | 'WorkflowDashboard' | 'ApprovalCenter' | 'Intelligence' | 'ProfileOrg';

export const AppNavigator: React.FC = () => {
  const { isAuthenticated, isLoading } = useMobileAuth();
  const [currentScreen, setCurrentScreen] = useState<string>('Dashboard');
  const [screenParams, setScreenParams] = useState<any>(null);
  const [history, setHistory] = useState<string[]>(['Dashboard']);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Initializing FlowReach Mobile...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  const navigate = (route: string, params?: any) => {
    setScreenParams(params || null);
    setHistory((prev) => [...prev, route]);
    setCurrentScreen(route);
  };

  const goBack = () => {
    if (history.length > 1) {
      const nextHistory = [...history];
      nextHistory.pop();
      const prevScreen = nextHistory[nextHistory.length - 1];
      setHistory(nextHistory);
      setCurrentScreen(prevScreen);
    } else {
      setCurrentScreen('Dashboard');
    }
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'Dashboard':
        return <DashboardScreen navigation={{ navigate }} />;
      case 'CrmLeads':
        return <CrmLeadsScreen navigation={{ navigate }} />;
      case 'LeadDetail':
        return <LeadDetailScreen route={{ params: screenParams }} navigation={{ goBack }} />;
      case 'ApprovalCenter':
      case 'WorkflowApprovalCenter':
        return <WorkflowApprovalCenterScreen navigation={{ navigate, goBack }} />;
      case 'WorkflowDashboard':
        return <WorkflowDashboardScreen navigation={{ navigate, goBack }} />;
      case 'WorkflowCatalog':
        return <WorkflowCatalogScreen navigation={{ navigate, goBack }} />;
      case 'WorkflowDetail':
        return <WorkflowDetailScreen route={{ params: screenParams }} navigation={{ navigate, goBack }} />;
      case 'WorkflowViewer':
        return <WorkflowViewerScreen route={{ params: screenParams }} navigation={{ navigate, goBack }} />;
      case 'WorkflowExecutionMonitor':
        return <WorkflowExecutionMonitorScreen route={{ params: screenParams }} navigation={{ navigate, goBack }} />;
      case 'WorkflowTemplates':
        return <WorkflowTemplatesScreen navigation={{ navigate, goBack }} />;
      case 'WorkflowMarketplace':
        return <WorkflowMarketplaceScreen navigation={{ navigate, goBack }} />;
      case 'WorkflowMarketplaceDetail':
        return <WorkflowMarketplaceDetailScreen route={{ params: screenParams }} navigation={{ navigate, goBack }} />;
      case 'WorkflowAnalytics':
        return <WorkflowAnalyticsScreen navigation={{ navigate, goBack }} />;
      case 'WorkflowVersions':
        return <WorkflowVersionsScreen route={{ params: screenParams }} navigation={{ navigate, goBack }} />;
      case 'SalesPipeline':
        return <SalesPipelineScreen />;
      case 'Intelligence':
        return <IntelligenceScreen />;
      case 'RevenueCommand':
        return <RevenueCommandScreen />;
      case 'IntegrationHub':
        return <IntegrationHubScreen />;
      case 'TenantSwitcher':
        return <TenantSwitcherScreen navigation={{ navigate }} />;
      case 'SupportHelpdesk':
        return <SupportHelpdeskScreen navigation={{ navigate }} />;
      case 'MarketingCommand':
        return <MarketingCommandScreen navigation={{ navigate, goBack }} />;
      case 'MarketingOverview':
        return <MarketingOverviewScreen navigation={{ navigate, goBack }} />;
      case 'MarketingCampaigns':
        return <MarketingCampaignsScreen navigation={{ navigate, goBack }} />;
      case 'MarketingApprovals':
        return <MarketingApprovalsScreen navigation={{ navigate, goBack }} />;
      case 'MarketingAiContent':
        return <MarketingAiContentScreen navigation={{ navigate, goBack }} />;
      case 'MarketingNotifications':
        return <MarketingNotificationCenterScreen navigation={{ navigate, goBack }} />;
      case 'AiAgents':
        return <AiAgentsScreen />;
      case 'AiWorkflow':
        return <AiWorkflowScreen navigation={{ navigate, goBack }} />;
      case 'Campaigns':
        return <CampaignsScreen navigation={{ navigate, goBack }} />;
      case 'UnifiedInbox':
        return <UnifiedInboxScreen />;
      case 'CustomerSuccess':
        return <CustomerSuccessScreen />;
      case 'Analytics':
        return <AnalyticsScreen />;
      case 'Notifications':
        return <NotificationsScreen navigation={{ navigate }} />;
      case 'Search':
        return <SearchScreen navigation={{ navigate }} />;
      case 'ProfileOrg':
        return <ProfileOrgScreen />;
      default:
        return <DashboardScreen navigation={{ navigate }} />;
    }
  };

  const mainTabs: { key: TabRoute; label: string; icon: string }[] = [
    { key: 'Dashboard', label: 'Overview', icon: '⚡' },
    { key: 'WorkflowDashboard', label: 'Workflows', icon: '🔄' },
    { key: 'ApprovalCenter', label: 'Approvals', icon: '✓' },
    { key: 'Intelligence', label: 'AI Brain', icon: '🧠' },
    { key: 'CrmLeads', label: 'Leads', icon: '👥' },
    { key: 'ProfileOrg', label: 'Settings', icon: '⚙' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#030712" />
      <View style={styles.screenContainer}>{renderScreen()}</View>

      {/* Persistent Bottom Tab Bar */}
      <View style={styles.tabBar}>
        {mainTabs.map((tab) => {
          const isActive = currentScreen === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => navigate(tab.key)}
            >
              <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>
                {tab.icon}
              </Text>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#030712',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#030712',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#818cf8',
    fontSize: 14,
    fontWeight: '600',
  },
  screenContainer: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#030712',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 8,
    paddingBottom: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIcon: {
    fontSize: 18,
    color: '#64748b',
    marginBottom: 2,
  },
  tabIconActive: {
    color: '#818cf8',
  },
  tabLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  tabLabelActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
