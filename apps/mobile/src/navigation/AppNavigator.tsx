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

type TabRoute = 'Dashboard' | 'CrmLeads' | 'Intelligence' | 'ApprovalCenter' | 'SalesPipeline' | 'ProfileOrg';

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
        return <ApprovalCenterScreen />;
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
      case 'AiAgents':
        return <AiAgentsScreen />;
      case 'Campaigns':
        return <CampaignsScreen />;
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
    { key: 'CrmLeads', label: 'Leads', icon: '👥' },
    { key: 'Intelligence', label: 'AI Brain', icon: '🧠' },
    { key: 'ApprovalCenter', label: 'Approvals', icon: '✓' },
    { key: 'SalesPipeline', label: 'Pipeline', icon: '📊' },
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
