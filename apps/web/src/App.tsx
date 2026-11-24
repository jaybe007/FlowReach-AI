import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { OrganisationSetupPage } from './pages/OrganisationSetupPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrganisationSettingsPage } from './pages/OrganisationSettingsPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { RoleManagementPage } from './pages/RoleManagementPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { DiscoveryStudioPage } from './pages/DiscoveryStudioPage';
import { BusinessProfilePage } from './pages/BusinessProfilePage';
import { SavedBusinessesPage } from './pages/SavedBusinessesPage';
import { DiscoveryDashboardPage } from './pages/DiscoveryDashboardPage';

// Phase 3 CRM Pages
import { PipelineKanbanPage } from './pages/PipelineKanbanPage';
import { LeadsListPage } from './pages/LeadsListPage';
import { LeadDetailPage } from './pages/LeadDetailPage';
import { TasksPage } from './pages/TasksPage';
import { CrmAnalyticsPage } from './pages/CrmAnalyticsPage';
import { DeduplicationPage } from './pages/DeduplicationPage';

// Phase 4 Telegram Pages
import { TelegramSettingsPage } from './pages/TelegramSettingsPage';
import { TelegramAdminPage } from './pages/TelegramAdminPage';

// Phase 5 AI Agent & Workflow Automation Pages
import { AiCommandCentrePage } from './pages/AiCommandCentrePage';
import { AiAgentsPage } from './pages/AiAgentsPage';
import { ApprovalInboxPage } from './pages/ApprovalInboxPage';
import { WorkflowListPage } from './pages/WorkflowListPage';
import { VisualWorkflowBuilderPage } from './pages/VisualWorkflowBuilderPage';
import { AutomationAnalyticsPage } from './pages/AutomationAnalyticsPage';

// Phase 6 Multichannel Communication Pages
import { UnifiedInboxPage } from './pages/UnifiedInboxPage';
import { CampaignListPage } from './pages/CampaignListPage';
import { CampaignBuilderPage } from './pages/CampaignBuilderPage';
import { CommunicationChannelsPage } from './pages/CommunicationChannelsPage';
import { CommunicationAnalyticsPage } from './pages/CommunicationAnalyticsPage';

// Phase 7 Sales & Deal Management Pages
import { SalesCommandCentrePage } from './pages/SalesCommandCentrePage';
import { SalesPipelinePage } from './pages/SalesPipelinePage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { ProposalStudioPage } from './pages/ProposalStudioPage';
import { QuotationCentrePage } from './pages/QuotationCentrePage';
import { ContractManagementPage } from './pages/ContractManagementPage';
import { CustomerOnboardingPage } from './pages/CustomerOnboardingPage';
import { SalesAnalyticsPage } from './pages/SalesAnalyticsPage';

// Phase 8 Customer Success Pages
import { CustomerSuccessCommandCentrePage } from './pages/CustomerSuccessCommandCentrePage';
import { Customer360Page } from './pages/Customer360Page';
import { SupportTicketingPage } from './pages/SupportTicketingPage';
import { KnowledgeBasePage } from './pages/KnowledgeBasePage';
import { RetentionCentrePage } from './pages/RetentionCentrePage';
import { RenewalCentrePage } from './pages/RenewalCentrePage';
import { CustomerPortalPage } from './pages/CustomerPortalPage';

// Phase 9 Enterprise BI & Decision Intelligence Pages
import { ExecutiveIntelligenceDashboardPage } from './pages/ExecutiveIntelligenceDashboardPage';
import { SalesCrmAnalyticsPage } from './pages/SalesCrmAnalyticsPage';
import { MarketingCampaignAnalyticsPage } from './pages/MarketingCampaignAnalyticsPage';
import { AiOperationsAnalyticsPage } from './pages/AiOperationsAnalyticsPage';
import { PredictiveForecastingPage } from './pages/PredictiveForecastingPage';
import { AiBiAnalystPage } from './pages/AiBiAnalystPage';
import { ReportBuilderPage } from './pages/ReportBuilderPage';
import { DataQualityObservabilityPage } from './pages/DataQualityObservabilityPage';

// Phase 10 SaaS Subscription Management, Billing, Licensing and Platform Monetisation
import { PricingComparisonPage } from './pages/PricingComparisonPage';
import { CustomerBillingPortalPage } from './pages/CustomerBillingPortalPage';
import { PlatformAdminDashboardPage } from './pages/PlatformAdminDashboardPage';

// Phase 11 Enterprise Security, Compliance, Governance & Platform Protection
import { EnterpriseSecurityPage } from './pages/EnterpriseSecurityPage';

// Phase 12 Enterprise Integrations, Open API, Developer Portal & Webhooks
import { EnterpriseIntegrationsPage } from './pages/EnterpriseIntegrationsPage';

// Phase 13 Enterprise Deployment, DevOps, CI/CD, Observability & Production Operations
import { EnterpriseOperationsPage } from './pages/EnterpriseOperationsPage';

// Phase 15 Enterprise AI Intelligence, Predictive Analytics & Autonomous Agents
import { EnterpriseAiCommandCenterPage } from './pages/EnterpriseAiCommandCenterPage';

// Phase 16 Enterprise Revenue Intelligence, Customer Lifecycle & Autonomous Growth
import { EnterpriseRevenueCommandCenterPage } from './pages/EnterpriseRevenueCommandCenterPage';

// Phase 18 Global Multi-Tenant, White-Label & Reseller SaaS
import { GlobalSaaSAdminPage } from './pages/GlobalSaaSAdminPage';

// Phase 19 Enterprise Customer Support & AI Helpdesk
import { EnterpriseSupportPage } from './pages/EnterpriseSupportPage';

export const App: React.FC = () => {
  const { isAuthenticated, isLoading, activeOrganisationId } = useAuth();
  const [currentPath, setCurrentPath] = useState<string>(
    window.location.pathname || '/dashboard',
  );

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-brand-600/30 animate-pulse">
          F
        </div>
        <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400 font-medium">Initializing FlowReach AI...</p>
      </div>
    );
  }

  // Public unauthenticated routes
  if (currentPath === '/login') {
    return isAuthenticated ? (
      <DashboardPage onNavigate={navigate} />
    ) : (
      <LoginPage onNavigate={navigate} />
    );
  }

  if (currentPath === '/register') {
    return <RegisterPage onNavigate={navigate} />;
  }

  if (currentPath === '/forgot-password') {
    return <ForgotPasswordPage onNavigate={navigate} />;
  }

  if (currentPath === '/reset-password') {
    return <ResetPasswordPage onNavigate={navigate} />;
  }

  if (currentPath === '/verify-email') {
    return <VerifyEmailPage onNavigate={navigate} />;
  }

  // Phase 8 Public Customer Portal Route (Token-based)
  if (currentPath.startsWith('/portal')) {
    return <CustomerPortalPage />;
  }

  // Phase 10 Public SaaS Pricing & Plan Comparison Route
  if (currentPath === '/pricing') {
    return <PricingComparisonPage onNavigate={navigate} />;
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <LoginPage onNavigate={navigate} />;
  }

  // If user has no organisation yet, route to onboarding setup
  if (!activeOrganisationId && currentPath !== '/onboarding') {
    return <OrganisationSetupPage onNavigate={navigate} />;
  }

  // Authenticated Protected Views within AppLayout
  const renderProtectedPage = () => {
    // Dynamic Lead Detail Route
    if (currentPath.startsWith('/crm/leads/')) {
      const leadId = currentPath.split('/crm/leads/')[1];
      return <LeadDetailPage leadId={leadId} onNavigate={navigate} />;
    }

    if (currentPath.startsWith('/discovery/business/')) {
      const businessId = currentPath.split('/discovery/business/')[1];
      return <BusinessProfilePage businessId={businessId} onNavigate={navigate} />;
    }

    if (currentPath.startsWith('/workflows/builder')) {
      return <VisualWorkflowBuilderPage />;
    }

    if (currentPath.startsWith('/campaigns/builder/')) {
      const campId = currentPath.split('/campaigns/builder/')[1];
      return <CampaignBuilderPage campaignId={campId} onNavigate={navigate} />;
    }

    if (currentPath.startsWith('/sales/opportunities/')) {
      const oppId = currentPath.split('/sales/opportunities/')[1];
      return <OpportunityDetailPage opportunityId={oppId} onNavigate={navigate} />;
    }

    switch (currentPath) {
      // Phase 8 Customer Success Routes
      case '/cs/command':
        return <CustomerSuccessCommandCentrePage onNavigate={navigate} />;
      case '/cs/customers':
        return <Customer360Page onNavigate={navigate} />;
      case '/cs/support':
        return <SupportTicketingPage onNavigate={navigate} />;
      case '/cs/knowledge':
        return <KnowledgeBasePage onNavigate={navigate} />;
      case '/cs/retention':
        return <RetentionCentrePage onNavigate={navigate} />;
      case '/cs/renewals':
        return <RenewalCentrePage onNavigate={navigate} />;

      // Phase 7 Sales & Deal Management Routes
      case '/sales/command':
        return <SalesCommandCentrePage onNavigate={navigate} />;
      case '/sales/pipelines':
        return <SalesPipelinePage onNavigate={navigate} />;
      case '/sales/proposals':
        return <ProposalStudioPage onNavigate={navigate} />;
      case '/sales/quotations':
        return <QuotationCentrePage onNavigate={navigate} />;
      case '/sales/contracts':
        return <ContractManagementPage onNavigate={navigate} />;
      case '/sales/onboarding':
        return <CustomerOnboardingPage onNavigate={navigate} />;
      case '/sales/analytics':
        return <SalesAnalyticsPage onNavigate={navigate} />;

      // Phase 6 Multichannel Communication Routes
      case '/inbox':
        return <UnifiedInboxPage onNavigate={navigate} />;
      case '/campaigns':
        return <CampaignListPage onNavigate={navigate} />;
      case '/communication/channels':
        return <CommunicationChannelsPage onNavigate={navigate} />;
      case '/communication/analytics':
        return <CommunicationAnalyticsPage onNavigate={navigate} />;
      // Phase 3 CRM Routes
      case '/crm/pipelines':
        return (
          <PipelineKanbanPage
            onNavigate={navigate}
            onSelectLead={(id) => navigate(`/crm/leads/${id}`)}
          />
        );
      case '/crm/leads':
        return (
          <LeadsListPage
            onNavigate={navigate}
            onSelectLead={(id) => navigate(`/crm/leads/${id}`)}
          />
        );
      case '/crm/tasks':
        return (
          <TasksPage
            onNavigate={navigate}
            onSelectLead={(id) => navigate(`/crm/leads/${id}`)}
          />
        );
      case '/crm/analytics':
        return <CrmAnalyticsPage onNavigate={navigate} />;
      case '/crm/deduplication':
        return (
          <DeduplicationPage
            onNavigate={navigate}
            onSelectLead={(id) => navigate(`/crm/leads/${id}`)}
          />
        );

      // Phase 4 Telegram Routes
      case '/settings/telegram':
        return <TelegramSettingsPage onNavigate={navigate} />;
      case '/admin/telegram':
        return <TelegramAdminPage onNavigate={navigate} />;

      // Phase 5 AI Agents & Workflow Routes
      case '/ai/command':
        return <AiCommandCentrePage />;
      case '/ai/agents':
        return <AiAgentsPage />;
      case '/approvals':
        return <ApprovalInboxPage />;
      case '/workflows':
        return <WorkflowListPage />;
      case '/ai/analytics':
        return <AutomationAnalyticsPage />;

      // Phase 2 Discovery Routes
      case '/discovery':
        return (
          <DiscoveryStudioPage
            onNavigate={navigate}
            onSelectBusiness={(id) => navigate(`/discovery/business/${id}`)}
          />
        );
      case '/discovery/saved':
        return (
          <SavedBusinessesPage
            onNavigate={navigate}
            onSelectBusiness={(id) => navigate(`/discovery/business/${id}`)}
          />
        );
      case '/discovery/analytics':
        return <DiscoveryDashboardPage onNavigate={navigate} />;

      // Phase 9 Enterprise Business Intelligence & Analytics Routes
      case '/analytics/executive':
        return <ExecutiveIntelligenceDashboardPage />;
      case '/analytics/sales':
        return <SalesCrmAnalyticsPage />;
      case '/analytics/marketing':
        return <MarketingCampaignAnalyticsPage />;
      case '/analytics/ai-operations':
        return <AiOperationsAnalyticsPage />;
      case '/analytics/forecasting':
        return <PredictiveForecastingPage />;
      case '/analytics/ai-analyst':
        return <AiBiAnalystPage />;
      case '/analytics/reports':
        return <ReportBuilderPage />;
      case '/analytics/data-quality':
        return <DataQualityObservabilityPage />;

      // Phase 10 SaaS Subscription Management, Billing, Licensing and Platform Monetisation
      case '/billing':
        return <CustomerBillingPortalPage onNavigate={navigate} />;
      case '/pricing':
        return <PricingComparisonPage onNavigate={navigate} />;
      case '/platform-admin':
        return <PlatformAdminDashboardPage onNavigate={navigate} />;

      // Phase 11 Enterprise Security, Compliance, Governance & Platform Protection
      case '/security':
        return <EnterpriseSecurityPage />;

      // Phase 12 Enterprise Integrations, Open API, Developer Portal & Webhooks
      case '/integrations':
      case '/developers':
      case '/webhooks':
        return <EnterpriseIntegrationsPage />;

      // Phase 13 Enterprise Deployment, DevOps, CI/CD, Observability & Production Operations
      case '/operations':
        return <EnterpriseOperationsPage />;

      // Phase 15 Enterprise AI Intelligence & Autonomous Agents
      case '/intelligence':
        return <EnterpriseAiCommandCenterPage />;

      // Phase 16 Enterprise Revenue Intelligence, Customer Lifecycle & Autonomous Growth
      case '/revenue':
        return <EnterpriseRevenueCommandCenterPage />;

      // Phase 18 Global Multi-Tenant, White-Label & Reseller SaaS
      case '/global-admin':
      case '/global-saas':
      case '/white-label':
      case '/resellers':
        return <GlobalSaaSAdminPage />;

      // Phase 19 Enterprise Customer Support & AI Helpdesk
      case '/support':
      case '/helpdesk':
      case '/support-centre':
        return <EnterpriseSupportPage />;

      // Core System Settings
      case '/onboarding':
        return <OrganisationSetupPage onNavigate={navigate} />;
      case '/settings/organisation':
        return <OrganisationSettingsPage onNavigate={navigate} />;
      case '/settings/users':
        return <UserManagementPage onNavigate={navigate} />;
      case '/settings/roles':
        return <RoleManagementPage onNavigate={navigate} />;
      case '/settings/profile':
        return <ProfileSettingsPage onNavigate={navigate} />;
      case '/dashboard':
      default:
        return <DashboardPage onNavigate={navigate} />;
    }
  };

  return (
    <AppLayout currentPath={currentPath} onNavigate={navigate}>
      {renderProtectedPage()}
    </AppLayout>
  );
};
