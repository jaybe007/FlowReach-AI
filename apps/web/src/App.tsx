import React, { useState, useEffect, Suspense } from 'react';
import { useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { OrganisationSetupPage } from './pages/OrganisationSetupPage';
import { DashboardPage } from './pages/DashboardPage';

function lazyNamed<M extends Record<string, any>, K extends keyof M>(
  loader: () => Promise<M>,
  exportName: K,
): React.LazyExoticComponent<M[K]> {
  return React.lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });
}

const RouteFallback: React.FC = () => (
  <div className="min-h-[320px] flex flex-col items-center justify-center space-y-3 py-16">
    <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    <p className="text-xs text-slate-400 font-medium">Loading workspace module...</p>
  </div>
);

const RegisterPage = lazyNamed(() => import('./pages/RegisterPage'), 'RegisterPage');
const ForgotPasswordPage = lazyNamed(() => import('./pages/ForgotPasswordPage'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyNamed(() => import('./pages/ResetPasswordPage'), 'ResetPasswordPage');
const VerifyEmailPage = lazyNamed(() => import('./pages/VerifyEmailPage'), 'VerifyEmailPage');
const OrganisationSettingsPage = lazyNamed(() => import('./pages/OrganisationSettingsPage'), 'OrganisationSettingsPage');
const UserManagementPage = lazyNamed(() => import('./pages/UserManagementPage'), 'UserManagementPage');
const RoleManagementPage = lazyNamed(() => import('./pages/RoleManagementPage'), 'RoleManagementPage');
const ProfileSettingsPage = lazyNamed(() => import('./pages/ProfileSettingsPage'), 'ProfileSettingsPage');
const DiscoveryStudioPage = lazyNamed(() => import('./pages/DiscoveryStudioPage'), 'DiscoveryStudioPage');
const BusinessProfilePage = lazyNamed(() => import('./pages/BusinessProfilePage'), 'BusinessProfilePage');
const SavedBusinessesPage = lazyNamed(() => import('./pages/SavedBusinessesPage'), 'SavedBusinessesPage');
const DiscoveryDashboardPage = lazyNamed(() => import('./pages/DiscoveryDashboardPage'), 'DiscoveryDashboardPage');

// Phase 3 CRM Pages
const PipelineKanbanPage = lazyNamed(() => import('./pages/PipelineKanbanPage'), 'PipelineKanbanPage');
const LeadsListPage = lazyNamed(() => import('./pages/LeadsListPage'), 'LeadsListPage');
const LeadDetailPage = lazyNamed(() => import('./pages/LeadDetailPage'), 'LeadDetailPage');
const TasksPage = lazyNamed(() => import('./pages/TasksPage'), 'TasksPage');
const CrmAnalyticsPage = lazyNamed(() => import('./pages/CrmAnalyticsPage'), 'CrmAnalyticsPage');
const DeduplicationPage = lazyNamed(() => import('./pages/DeduplicationPage'), 'DeduplicationPage');

// Phase 4 Telegram Pages
const TelegramSettingsPage = lazyNamed(() => import('./pages/TelegramSettingsPage'), 'TelegramSettingsPage');
const TelegramAdminPage = lazyNamed(() => import('./pages/TelegramAdminPage'), 'TelegramAdminPage');

// Phase 5 AI Agent & Workflow Automation Pages
const AiCommandCentrePage = lazyNamed(() => import('./pages/AiCommandCentrePage'), 'AiCommandCentrePage');
const AiAgentsPage = lazyNamed(() => import('./pages/AiAgentsPage'), 'AiAgentsPage');
const AutomationAnalyticsPage = lazyNamed(() => import('./pages/AutomationAnalyticsPage'), 'AutomationAnalyticsPage');
const EnterpriseWorkflowStudioPage = lazyNamed(
  () => import('./pages/EnterpriseWorkflowStudioPage'),
  'EnterpriseWorkflowStudioPage',
);

// Phase 6 Multichannel Communication Pages
const UnifiedInboxPage = lazyNamed(() => import('./pages/UnifiedInboxPage'), 'UnifiedInboxPage');
const CampaignListPage = lazyNamed(() => import('./pages/CampaignListPage'), 'CampaignListPage');
const CampaignBuilderPage = lazyNamed(() => import('./pages/CampaignBuilderPage'), 'CampaignBuilderPage');
const CommunicationChannelsPage = lazyNamed(
  () => import('./pages/CommunicationChannelsPage'),
  'CommunicationChannelsPage',
);
const CommunicationAnalyticsPage = lazyNamed(
  () => import('./pages/CommunicationAnalyticsPage'),
  'CommunicationAnalyticsPage',
);

// Phase 7 Sales & Deal Management Pages
const SalesCommandCentrePage = lazyNamed(() => import('./pages/SalesCommandCentrePage'), 'SalesCommandCentrePage');
const SalesPipelinePage = lazyNamed(() => import('./pages/SalesPipelinePage'), 'SalesPipelinePage');
const OpportunityDetailPage = lazyNamed(() => import('./pages/OpportunityDetailPage'), 'OpportunityDetailPage');
const ProposalStudioPage = lazyNamed(() => import('./pages/ProposalStudioPage'), 'ProposalStudioPage');
const QuotationCentrePage = lazyNamed(() => import('./pages/QuotationCentrePage'), 'QuotationCentrePage');
const ContractManagementPage = lazyNamed(() => import('./pages/ContractManagementPage'), 'ContractManagementPage');
const CustomerOnboardingPage = lazyNamed(() => import('./pages/CustomerOnboardingPage'), 'CustomerOnboardingPage');
const SalesAnalyticsPage = lazyNamed(() => import('./pages/SalesAnalyticsPage'), 'SalesAnalyticsPage');

// Phase 8 Customer Success Pages
const CustomerSuccessCommandCentrePage = lazyNamed(
  () => import('./pages/CustomerSuccessCommandCentrePage'),
  'CustomerSuccessCommandCentrePage',
);
const Customer360Page = lazyNamed(() => import('./pages/Customer360Page'), 'Customer360Page');
const SupportTicketingPage = lazyNamed(() => import('./pages/SupportTicketingPage'), 'SupportTicketingPage');
const KnowledgeBasePage = lazyNamed(() => import('./pages/KnowledgeBasePage'), 'KnowledgeBasePage');
const RetentionCentrePage = lazyNamed(() => import('./pages/RetentionCentrePage'), 'RetentionCentrePage');
const RenewalCentrePage = lazyNamed(() => import('./pages/RenewalCentrePage'), 'RenewalCentrePage');
const CustomerPortalPage = lazyNamed(() => import('./pages/CustomerPortalPage'), 'CustomerPortalPage');

// Phase 9 Enterprise BI & Decision Intelligence Pages
const ExecutiveIntelligenceDashboardPage = lazyNamed(
  () => import('./pages/ExecutiveIntelligenceDashboardPage'),
  'ExecutiveIntelligenceDashboardPage',
);
const SalesCrmAnalyticsPage = lazyNamed(() => import('./pages/SalesCrmAnalyticsPage'), 'SalesCrmAnalyticsPage');
const MarketingCampaignAnalyticsPage = lazyNamed(
  () => import('./pages/MarketingCampaignAnalyticsPage'),
  'MarketingCampaignAnalyticsPage',
);
const AiOperationsAnalyticsPage = lazyNamed(
  () => import('./pages/AiOperationsAnalyticsPage'),
  'AiOperationsAnalyticsPage',
);
const PredictiveForecastingPage = lazyNamed(
  () => import('./pages/PredictiveForecastingPage'),
  'PredictiveForecastingPage',
);
const AiBiAnalystPage = lazyNamed(() => import('./pages/AiBiAnalystPage'), 'AiBiAnalystPage');
const ReportBuilderPage = lazyNamed(() => import('./pages/ReportBuilderPage'), 'ReportBuilderPage');
const DataQualityObservabilityPage = lazyNamed(
  () => import('./pages/DataQualityObservabilityPage'),
  'DataQualityObservabilityPage',
);

// Phase 10 / 22 SaaS Subscription Management, Billing, Licensing and Platform Monetisation
const PricingComparisonPage = lazyNamed(() => import('./pages/PricingComparisonPage'), 'PricingComparisonPage');
const CustomerBillingPortalPage = lazyNamed(
  () => import('./pages/CustomerBillingPortalPage'),
  'CustomerBillingPortalPage',
);
const PlatformAdminDashboardPage = lazyNamed(
  () => import('./pages/PlatformAdminDashboardPage'),
  'PlatformAdminDashboardPage',
);
const SubscriptionLifecycleAdminPage = lazyNamed(
  () => import('./pages/SubscriptionLifecycleAdminPage'),
  'SubscriptionLifecycleAdminPage',
);
const PaymentManagementAdminPage = lazyNamed(
  () => import('./pages/PaymentManagementAdminPage'),
  'PaymentManagementAdminPage',
);
const TaxManagementAdminPage = lazyNamed(() => import('./pages/TaxManagementAdminPage'), 'TaxManagementAdminPage');
const EnterpriseLicensingAdminPage = lazyNamed(
  () => import('./pages/EnterpriseLicensingAdminPage'),
  'EnterpriseLicensingAdminPage',
);
const CustomerLicensingPage = lazyNamed(() => import('./pages/CustomerLicensingPage'), 'CustomerLicensingPage');
const CustomerCommercialPortalPage = lazyNamed(
  () => import('./pages/CustomerCommercialPortalPage'),
  'CustomerCommercialPortalPage',
);
const SaasAdminConsolePage = lazyNamed(() => import('./pages/SaasAdminConsolePage'), 'SaasAdminConsolePage');
const RevenueIntelligencePage = lazyNamed(
  () => import('./pages/RevenueIntelligencePage'),
  'RevenueIntelligencePage',
);
const CollectionsDunningAdminPage = lazyNamed(
  () => import('./pages/CollectionsDunningAdminPage'),
  'CollectionsDunningAdminPage',
);
const EnterpriseContractsAdminPage = lazyNamed(
  () => import('./pages/EnterpriseContractsAdminPage'),
  'EnterpriseContractsAdminPage',
);
const CommercialCatalogueAdminPage = lazyNamed(
  () => import('./pages/CommercialCatalogueAdminPage'),
  'CommercialCatalogueAdminPage',
);
const ComplianceAuditAdminPage = lazyNamed(
  () => import('./pages/ComplianceAuditAdminPage'),
  'ComplianceAuditAdminPage',
);

// Phase 11 Enterprise Security, Compliance, Governance & Platform Protection
const EnterpriseSecurityPage = lazyNamed(() => import('./pages/EnterpriseSecurityPage'), 'EnterpriseSecurityPage');

// Phase 12 Enterprise Integrations, Open API, Developer Portal & Webhooks
const EnterpriseIntegrationsPage = lazyNamed(
  () => import('./pages/EnterpriseIntegrationsPage'),
  'EnterpriseIntegrationsPage',
);

// Phase 13 Enterprise Deployment, DevOps, CI/CD, Observability & Production Operations
const EnterpriseOperationsPage = lazyNamed(
  () => import('./pages/EnterpriseOperationsPage'),
  'EnterpriseOperationsPage',
);

// Phase 15 Enterprise AI Intelligence, Predictive Analytics & Autonomous Agents
const EnterpriseAiCommandCenterPage = lazyNamed(
  () => import('./pages/EnterpriseAiCommandCenterPage'),
  'EnterpriseAiCommandCenterPage',
);

// Phase 16 Enterprise Revenue Intelligence, Customer Lifecycle & Autonomous Growth
const EnterpriseRevenueCommandCenterPage = lazyNamed(
  () => import('./pages/EnterpriseRevenueCommandCenterPage'),
  'EnterpriseRevenueCommandCenterPage',
);

// Phase 18 Global Multi-Tenant, White-Label & Reseller SaaS
const GlobalSaaSAdminPage = lazyNamed(() => import('./pages/GlobalSaaSAdminPage'), 'GlobalSaaSAdminPage');

// Phase 19 Enterprise Customer Support & AI Helpdesk
const EnterpriseSupportPage = lazyNamed(() => import('./pages/EnterpriseSupportPage'), 'EnterpriseSupportPage');

// Phase 20 Enterprise Marketing Campaign Management, AI Content Generation & Marketing Performance Intelligence
const EnterpriseMarketingCommandCenterPage = lazyNamed(
  () => import('./pages/EnterpriseMarketingCommandCenterPage'),
  'EnterpriseMarketingCommandCenterPage',
);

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
  if (currentPath === '/login' && !isAuthenticated) {
    return <LoginPage onNavigate={navigate} />;
  }

  if (currentPath === '/register') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <RegisterPage onNavigate={navigate} />
      </Suspense>
    );
  }

  if (currentPath === '/forgot-password') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <ForgotPasswordPage onNavigate={navigate} />
      </Suspense>
    );
  }

  if (currentPath === '/reset-password') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <ResetPasswordPage onNavigate={navigate} />
      </Suspense>
    );
  }

  if (currentPath === '/verify-email') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <VerifyEmailPage onNavigate={navigate} />
      </Suspense>
    );
  }

  // Phase 8 Public Customer Portal Route (Unauthenticated or Token-based)
  const hasPublicPortalToken =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('token');
  if (
    currentPath.startsWith('/portal') &&
    (!isAuthenticated || hasPublicPortalToken || currentPath.startsWith('/portal/'))
  ) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <CustomerPortalPage />
      </Suspense>
    );
  }

  // Phase 10 Public SaaS Pricing & Plan Comparison Route
  if (currentPath === '/pricing') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <PricingComparisonPage onNavigate={navigate} />
      </Suspense>
    );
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

    if (currentPath.startsWith('/workflows/designer/')) {
      const wfId = currentPath.split('/workflows/designer/')[1];
      return <EnterpriseWorkflowStudioPage initialTab="designer" initialWorkflowId={wfId} />;
    }

    if (currentPath.startsWith('/workflows/executions/')) {
      const execId = currentPath.split('/workflows/executions/')[1];
      return <EnterpriseWorkflowStudioPage initialTab="executions" initialWorkflowId={execId} />;
    }

    if (currentPath.startsWith('/workflows/builder')) {
      return <EnterpriseWorkflowStudioPage initialTab="designer" />;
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

      // Phase 5 & 21 AI Agents & Workflow Routes
      case '/ai/command':
        return <AiCommandCentrePage />;
      case '/ai/agents':
        return <AiAgentsPage />;
      case '/workflows':
        return <EnterpriseWorkflowStudioPage initialTab="dashboard" />;
      case '/workflows/designer':
        return <EnterpriseWorkflowStudioPage initialTab="designer" />;
      case '/workflows/ai-studio':
      case '/ai/workflows':
        return <EnterpriseWorkflowStudioPage initialTab="ai-studio" />;
      case '/workflows/executions':
        return <EnterpriseWorkflowStudioPage initialTab="executions" />;
      case '/approvals':
      case '/workflows/approvals':
        return <EnterpriseWorkflowStudioPage initialTab="approvals" />;
      case '/workflows/versions':
        return <EnterpriseWorkflowStudioPage initialTab="versions" />;
      case '/workflows/templates':
        return <EnterpriseWorkflowStudioPage initialTab="templates" />;
      case '/workflows/analytics':
        return <EnterpriseWorkflowStudioPage initialTab="analytics" />;
      case '/workflows/integrations':
        return <EnterpriseWorkflowStudioPage initialTab="integrations" />;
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
      case '/admin/subscriptions':
      case '/subscriptions/lifecycle':
        return <SubscriptionLifecycleAdminPage />;
      case '/admin/payments':
      case '/payments':
      case '/payments/management':
        return <PaymentManagementAdminPage />;
      case '/admin/tax':
      case '/tax/admin':
      case '/tax/compliance':
        return <TaxManagementAdminPage />;
      case '/licensing':
        return <CustomerLicensingPage />;
      case '/portal':
      case '/self-service':
        return <CustomerCommercialPortalPage onNavigate={navigate} />;
      case '/admin/licensing':
      case '/licensing/admin':
        return <EnterpriseLicensingAdminPage />;
      case '/admin/console':
      case '/saas-admin':
        return <SaasAdminConsolePage onNavigate={navigate} />;
      case '/admin/revenue-intelligence':
      case '/revenue-intelligence':
        return <RevenueIntelligencePage onNavigate={navigate} />;
      case '/admin/collections':
      case '/admin/dunning':
        return <CollectionsDunningAdminPage onNavigate={navigate} />;
      case '/admin/contracts':
      case '/admin/provisioning':
        return <EnterpriseContractsAdminPage onNavigate={navigate} />;
      case '/admin/catalogue':
      case '/admin/commercial-catalogue':
        return <CommercialCatalogueAdminPage />;
      case '/admin/compliance-audit':
        return <ComplianceAuditAdminPage onNavigate={navigate} />;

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

      // Phase 20 Enterprise Marketing Campaign Management & Performance Intelligence
      case '/marketing':
      case '/marketing-centre':
      case '/campaigns-hub':
        return <EnterpriseMarketingCommandCenterPage onNavigate={navigate} />;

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
      <Suspense fallback={<RouteFallback />}>{renderProtectedPage()}</Suspense>
    </AppLayout>
  );
};
