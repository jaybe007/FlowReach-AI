import React, { useState } from 'react';
import {
  Globe,
  Building2,
  Users,
  Palette,
  Link,
  Briefcase,
  DollarSign,
  CreditCard,
  Percent,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Server,
  Layers,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  FileText,
  Search,
  Filter,
  ArrowUpRight,
  Cpu,
  RefreshCw,
  Award,
  Sparkles,
  Lock,
} from 'lucide-react';

export const GlobalSaaSAdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [rolePerspective, setRolePerspective] = useState<
    'platform_super_admin' | 'enterprise_admin' | 'white_label_partner' | 'reseller' | 'org_user'
  >('platform_super_admin');

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [isProvisioningModalOpen, setIsProvisioningModalOpen] = useState(false);

  // Mock Global Metrics
  const globalMetrics = {
    totalTenants: 1248,
    activeEnterpriseGroups: 42,
    connectedCustomDomains: 186,
    activeResellers: 64,
    monthlyRecurringRevenueUSD: 348500,
    provisioningSuccessRate: '99.4%',
    globalDataCenters: ['eu-west-1 (Ireland)', 'af-south-1 (Cape Town)', 'us-east-1 (N. Virginia)', 'eu-west-2 (London)'],
  };

  const navItems = [
    { id: 'overview', label: 'Global Overview', icon: Globe },
    { id: 'organisations', label: 'Organisations & Units', icon: Building2 },
    { id: 'enterprise_groups', label: 'Enterprise Groups', icon: Layers },
    { id: 'access_control', label: 'User & Access Mgmt', icon: Users },
    { id: 'white_label', label: 'White-Label SaaS', icon: Palette },
    { id: 'domains', label: 'Custom Domains', icon: Link },
    { id: 'resellers', label: 'Reseller Ecosystem', icon: Briefcase },
    { id: 'commissions', label: 'Commission Engine', icon: DollarSign },
    { id: 'pricing', label: 'Multi-Currency Pricing', icon: CreditCard },
    { id: 'tax_rules', label: 'Global Tax Rules', icon: Percent },
    { id: 'data_residency', label: 'Data Residency', icon: ShieldCheck },
    { id: 'provisioning', label: 'Tenant Provisioning', icon: Server },
    { id: 'entitlements', label: 'Feature Entitlements', icon: Award },
    { id: 'audit_centre', label: 'Global Audit Trail', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      {/* Top Header & Perspective Switcher */}
      <div className="bg-slate-900 text-white border-b border-slate-800 px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded tracking-wider uppercase">
                Phase 18
              </span>
              <h1 className="text-xl font-bold tracking-tight">Global SaaS & Multi-Tenant Management Centre</h1>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Cloud Current International Limited • Global Multi-Tenant, White-Label & Reseller Operations
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Perspective:
            </span>
            <select
              value={rolePerspective}
              onChange={(e) => setRolePerspective(e.target.value as any)}
              className="bg-slate-800 border border-slate-700 text-xs text-slate-200 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="platform_super_admin">Platform Super Admin (Cloud Current)</option>
              <option value="enterprise_admin">Enterprise Group Admin</option>
              <option value="white_label_partner">White-Label Partner</option>
              <option value="reseller">Reseller Partner</option>
              <option value="org_user">Standard Tenant User</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="max-w-7xl mx-auto px-6 pt-6 grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Navigation Sidebar */}
        <div className="lg:col-span-1 space-y-1">
          <div className="bg-white rounded-lg border border-slate-200 p-2 shadow-sm">
            <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">Navigation</div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-colors text-left ${
                    isSelected
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Platform Status Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-lg p-4 shadow-sm text-xs space-y-2 mt-4">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Tenant Isolation</span>
              <span className="bg-emerald-500/20 text-emerald-300 font-semibold px-2 py-0.5 rounded text-[10px]">
                Enforced
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              Row-Level Security, Redis namespacing, and BullMQ worker tenant segregation are active across all 215 models.
            </p>
          </div>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-4 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                    <span>Active Tenants</span>
                    <Building2 className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900 mt-2">{globalMetrics.totalTenants}</div>
                  <div className="text-[11px] text-emerald-600 flex items-center gap-1 mt-1 font-medium">
                    <TrendingUp className="w-3 h-3" /> +14% month-over-month
                  </div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                    <span>Enterprise Groups</span>
                    <Layers className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900 mt-2">{globalMetrics.activeEnterpriseGroups}</div>
                  <div className="text-[11px] text-slate-500 mt-1">Multi-company holdings</div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                    <span>Custom Domains</span>
                    <Link className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900 mt-2">{globalMetrics.connectedCustomDomains}</div>
                  <div className="text-[11px] text-emerald-600 mt-1 font-medium">100% SSL automated</div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                    <span>Monthly Revenue (USD)</span>
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900 mt-2">
                    ${(globalMetrics.monthlyRecurringRevenueUSD / 1000).toFixed(1)}k
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Converted from 10 currencies</div>
                </div>
              </div>

              {/* Conglomerate & Geographic Map Summary */}
              <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-600" /> International Deployment Footprint
                  </h3>
                  <button
                    onClick={() => setIsProvisioningModalOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors"
                  >
                    + Provision New Tenant
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="border border-slate-100 bg-slate-50 p-3 rounded-md space-y-2">
                    <div className="font-semibold text-slate-700">Primary AWS Regions</div>
                    <ul className="space-y-1 text-slate-600">
                      <li className="flex items-center justify-between">
                        <span>Europe (Ireland - eu-west-1):</span>
                        <span className="font-mono text-emerald-700 font-medium">Primary EU GDPR</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>Africa (Cape Town - af-south-1):</span>
                        <span className="font-mono text-emerald-700 font-medium">Primary NDPA Hub</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>US East (N. Virginia - us-east-1):</span>
                        <span className="font-mono text-emerald-700 font-medium">North America SaaS</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>UK (London - eu-west-2):</span>
                        <span className="font-mono text-emerald-700 font-medium">UK GDPR Sovereign</span>
                      </li>
                    </ul>
                  </div>

                  <div className="border border-slate-100 bg-slate-50 p-3 rounded-md space-y-2">
                    <div className="font-semibold text-slate-700">Top Reseller Channels</div>
                    <ul className="space-y-1 text-slate-600">
                      <li className="flex items-center justify-between">
                        <span>CloudReach Enterprise Partners (UK):</span>
                        <span className="font-semibold text-slate-900">48 Customers</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>West Africa Digital Resellers (Nigeria):</span>
                        <span className="font-semibold text-slate-900">112 Customers</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>Nordic Scale SaaS Agency:</span>
                        <span className="font-semibold text-slate-900">26 Customers</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>Direct Cloud Current Enterprise:</span>
                        <span className="font-semibold text-slate-900">1,062 Customers</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ENTERPRISE GROUPS */}
          {activeTab === 'enterprise_groups' && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Enterprise Conglomerates & Holding Companies</h3>
                  <p className="text-xs text-slate-500">Hierarchical multi-company management with consolidated reporting</p>
                </div>
                <button className="bg-blue-600 text-white text-xs font-medium px-3 py-1.5 rounded-md hover:bg-blue-700">
                  + Create Enterprise Group
                </button>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <table className="w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3 text-left">Group Name</th>
                      <th className="px-4 py-3 text-left">Parent Organisation</th>
                      <th className="px-4 py-3 text-left">Subsidiaries</th>
                      <th className="px-4 py-3 text-left">Data Sharing Policy</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-900">Apex Holdings Global Group</td>
                      <td className="px-4 py-3">Apex Corporate Parent (UK)</td>
                      <td className="px-4 py-3">6 Subsidiaries (NG, US, CA, AE)</td>
                      <td className="px-4 py-3">
                        <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded text-[11px] font-medium">
                          Consolidated Reporting
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[11px] font-medium">
                          Active
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button className="text-blue-600 hover:text-blue-800 font-medium">Manage DAG</button>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-900">Meridian Financial Enterprise</td>
                      <td className="px-4 py-3">Meridian Capital Holdings</td>
                      <td className="px-4 py-3">3 Subsidiaries (NG, GH, KE)</td>
                      <td className="px-4 py-3">
                        <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded text-[11px] font-medium">
                          Restricted
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[11px] font-medium">
                          Active
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button className="text-blue-600 hover:text-blue-800 font-medium">Manage DAG</button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: WHITE-LABEL SAAS */}
          {activeTab === 'white_label' && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">White-Label SaaS Platform & Brand Customisation</h3>
                <p className="text-xs text-slate-500">
                  Allow accredited agencies and resellers to deploy FlowReach AI under their own proprietary brand
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <label className="block font-semibold text-slate-700">Proprietary Brand Name</label>
                  <input
                    type="text"
                    defaultValue="SalesPulse AI Enterprise"
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />

                  <label className="block font-semibold text-slate-700">Brand Tagline</label>
                  <input
                    type="text"
                    defaultValue="Intelligent Sales Automation for Modern Teams"
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700">Primary Color</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input type="color" defaultValue="#4F46E5" className="w-8 h-8 rounded border border-slate-300 cursor-pointer" />
                        <span className="font-mono text-slate-600">#4F46E5</span>
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700">Accent Color</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input type="color" defaultValue="#06B6D4" className="w-8 h-8 rounded border border-slate-300 cursor-pointer" />
                        <span className="font-mono text-slate-600">#06B6D4</span>
                      </div>
                    </div>
                  </div>

                  <label className="block font-semibold text-slate-700">Email Sender Name & Address</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      defaultValue="SalesPulse AI"
                      className="border border-slate-300 rounded px-3 py-2 text-xs"
                    />
                    <input
                      type="email"
                      defaultValue="support@salespulse.io"
                      className="border border-slate-300 rounded px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
                  <div className="font-semibold text-slate-800 flex items-center justify-between">
                    <span>Live Tenant Branding Preview</span>
                    <span className="bg-blue-100 text-blue-700 text-[10px] font-semibold px-2 py-0.5 rounded">
                      Isolated
                    </span>
                  </div>
                  <div className="border border-slate-200 bg-white rounded-md p-4 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="font-bold text-indigo-600 text-sm">SalesPulse AI</span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">Agency Portal</span>
                    </div>
                    <div className="space-y-1.5 text-[11px] text-slate-600">
                      <div>Sender: <strong>support@salespulse.io</strong></div>
                      <div>Custom Domain: <strong>app.salespulse.io</strong></div>
                      <div>Zero Platform Disclosure: <strong>FlowReach AI hidden from end-clients</strong></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CUSTOM DOMAINS */}
          {activeTab === 'domains' && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Custom Domains & DNS Verification Engine</h3>
                  <p className="text-xs text-slate-500">Automated CNAME routing, TXT challenge verification and SSL provisioning</p>
                </div>
                <button className="bg-blue-600 text-white text-xs font-medium px-3 py-1.5 rounded-md hover:bg-blue-700">
                  + Connect Custom Domain
                </button>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <table className="w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3 text-left">Custom Domain</th>
                      <th className="px-4 py-3 text-left">Tenant Organisation</th>
                      <th className="px-4 py-3 text-left">CNAME Target</th>
                      <th className="px-4 py-3 text-left">DNS Verification</th>
                      <th className="px-4 py-3 text-left">SSL Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-900">app.salespulse.io</td>
                      <td className="px-4 py-3">SalesPulse Agency Partner</td>
                      <td className="px-4 py-3 font-mono text-[11px]">cname.flowreach.ai</td>
                      <td className="px-4 py-3">
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 w-max">
                          <CheckCircle2 className="w-3 h-3" /> Verified (TXT)
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[11px] font-medium">
                          Active (TLS 1.3)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button className="text-slate-500 hover:text-slate-700 font-medium">Manage</button>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-900">crm.apexholdings.co.uk</td>
                      <td className="px-4 py-3">Apex Holdings Corporate</td>
                      <td className="px-4 py-3 font-mono text-[11px]">cname.flowreach.ai</td>
                      <td className="px-4 py-3">
                        <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 w-max">
                          <Clock className="w-3 h-3" /> Probing DNS
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[11px] font-medium">
                          Pending Verification
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button className="text-blue-600 hover:text-blue-800 font-medium">Verify Now</button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: RESELLER ECOSYSTEM */}
          {activeTab === 'resellers' && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Commercial Reseller & Partner Ecosystem</h3>
                  <p className="text-xs text-slate-500">Tiered partner agreements, referral codes, customer attribution and statements</p>
                </div>
                <button className="bg-blue-600 text-white text-xs font-medium px-3 py-1.5 rounded-md hover:bg-blue-700">
                  Review Applications (3)
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">West Africa Resellers</span>
                    <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded">Gold Tier</span>
                  </div>
                  <div className="text-slate-600">Referral Code: <span className="font-mono font-bold">REF-WA-2026</span></div>
                  <div className="text-slate-600">Commission Rate: <strong>25% (Recurring 12 Mo)</strong></div>
                  <div className="text-slate-600">Total Earned: <strong>$42,850.00</strong></div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">CloudReach UK Partners</span>
                    <span className="bg-purple-100 text-purple-700 text-[10px] font-bold px-2 py-0.5 rounded">Platinum</span>
                  </div>
                  <div className="text-slate-600">Referral Code: <span className="font-mono font-bold">REF-UK-EXP</span></div>
                  <div className="text-slate-600">Commission Rate: <strong>30% (Recurring 24 Mo)</strong></div>
                  <div className="text-slate-600">Total Earned: <strong>$89,200.00</strong></div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">Nordic Scale Agency</span>
                    <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded">Silver Tier</span>
                  </div>
                  <div className="text-slate-600">Referral Code: <span className="font-mono font-bold">REF-NORDIC</span></div>
                  <div className="text-slate-600">Commission Rate: <strong>20% (Recurring 12 Mo)</strong></div>
                  <div className="text-slate-600">Total Earned: <strong>$14,500.00</strong></div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: MULTI-CURRENCY PRICING */}
          {activeTab === 'pricing' && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Global Multi-Currency Subscription Pricing</h3>
                <p className="text-xs text-slate-500">Live exchange-rate conversions preserving original financial amounts</p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Select Market Currency:</span>
                {['USD', 'EUR', 'GBP', 'NGN', 'CAD', 'AUD', 'GHS', 'ZAR', 'KES', 'AED'].map((curr) => (
                  <button
                    key={curr}
                    onClick={() => setSelectedCurrency(curr)}
                    className={`px-2.5 py-1 rounded font-mono font-semibold transition-colors ${
                      selectedCurrency === curr ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <table className="w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3 text-left">Plan Name</th>
                      <th className="px-4 py-3 text-left">Monthly Price ({selectedCurrency})</th>
                      <th className="px-4 py-3 text-left">Annual Price ({selectedCurrency})</th>
                      <th className="px-4 py-3 text-left">Included Users</th>
                      <th className="px-4 py-3 text-left">Included AI Quotas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-900">Starter Plan</td>
                      <td className="px-4 py-3 font-mono font-bold">
                        {selectedCurrency === 'NGN' ? '₦75,000' : selectedCurrency === 'GBP' ? '£39' : '$49'}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {selectedCurrency === 'NGN' ? '₦750,000' : selectedCurrency === 'GBP' ? '£390' : '$490'}
                      </td>
                      <td className="px-4 py-3">3 Seats</td>
                      <td className="px-4 py-3">25,000 tokens/mo</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-900">Professional Plan</td>
                      <td className="px-4 py-3 font-mono font-bold">
                        {selectedCurrency === 'NGN' ? '₦225,000' : selectedCurrency === 'GBP' ? '£119' : '$149'}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {selectedCurrency === 'NGN' ? '₦2,250,000' : selectedCurrency === 'GBP' ? '£1,190' : '$1,490'}
                      </td>
                      <td className="px-4 py-3">10 Seats</td>
                      <td className="px-4 py-3">100,000 tokens/mo</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-900">Enterprise Conglomerate</td>
                      <td className="px-4 py-3 font-mono font-bold">
                        {selectedCurrency === 'NGN' ? '₦1,450,000' : selectedCurrency === 'GBP' ? '£750' : '$990'}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {selectedCurrency === 'NGN' ? '₦14,500,000' : selectedCurrency === 'GBP' ? '£7,500' : '$9,900'}
                      </td>
                      <td className="px-4 py-3">Unlimited Subsidiaries</td>
                      <td className="px-4 py-3">2,000,000 tokens/mo</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: TENANT PROVISIONING PIPELINE */}
          {activeTab === 'provisioning' && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Automated Idempotent 10-Step Provisioning Engine</h3>
                <p className="text-xs text-slate-500">Real-time status tracking across onboarding pipelines with rollback safety</p>
              </div>

              <div className="space-y-3">
                {[
                  { step: 1, title: 'VERIFY_REGISTRATION', status: 'Completed', detail: 'Validated domain identity and country code' },
                  { step: 2, title: 'CREATE_TENANT_RECORD', status: 'Completed', detail: 'Allocated tenant database record and UUID' },
                  { step: 3, title: 'CONFIGURE_ORG_SETTINGS', status: 'Completed', detail: 'Set currency, timezone and regional locale' },
                  { step: 4, title: 'CREATE_INITIAL_ADMIN', status: 'Completed', detail: 'Provisioned enterprise admin and RBAC permissions' },
                  { step: 5, title: 'ATTACH_SUBSCRIPTION', status: 'Completed', detail: 'Activated Enterprise Conglomerate contract' },
                  { step: 6, title: 'CONFIGURE_ENTITLEMENTS', status: 'Completed', detail: 'Enabled custom domains and white-label tokens' },
                  { step: 7, title: 'INITIALIZE_USAGE_METERING', status: 'Completed', detail: 'Created zero-baseline throughput ledger' },
                  { step: 8, title: 'APPLY_SECURITY_POLICIES', status: 'Completed', detail: 'Enforced MFA requirement and NDPA residency' },
                  { step: 9, title: 'PREPARE_WORKSPACE_DASHBOARD', status: 'Completed', detail: 'Seeded default pipelines and Kanban CRM' },
                  { step: 10, title: 'DISPATCH_WELCOME_NOTIFICATIONS', status: 'Completed', detail: 'Dispatched onboarding welcome email and magic links' },
                ].map((s) => (
                  <div key={s.step} className="flex items-center justify-between p-3 border border-slate-100 rounded-md bg-slate-50 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-[10px]">
                        {s.step}
                      </span>
                      <div>
                        <div className="font-semibold text-slate-800">{s.title}</div>
                        <div className="text-[11px] text-slate-500">{s.detail}</div>
                      </div>
                    </div>
                    <span className="bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {s.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: GLOBAL AUDIT TRAIL */}
          {activeTab === 'audit_centre' && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Platform-Wide Governance & Audit Centre</h3>
                <p className="text-xs text-slate-500">Tamper-evident ledger with HMAC-SHA256 signatures for SOC 2 and ISO 27001</p>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <table className="w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3 text-left">Timestamp</th>
                      <th className="px-4 py-3 text-left">Category</th>
                      <th className="px-4 py-3 text-left">Action</th>
                      <th className="px-4 py-3 text-left">Actor</th>
                      <th className="px-4 py-3 text-left">HMAC Signature</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="px-4 py-3 font-mono text-[11px]">2026-11-24 13:00:14</td>
                      <td className="px-4 py-3"><span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded">WHITE_LABEL</span></td>
                      <td className="px-4 py-3 font-medium">BRANDING_UPDATED</td>
                      <td className="px-4 py-3">admin@salespulse.io</td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-400">f8a9e71c...3b8d</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono text-[11px]">2026-11-24 12:45:22</td>
                      <td className="px-4 py-3"><span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded">RESELLER</span></td>
                      <td className="px-4 py-3 font-medium">COMMISSION_APPROVED</td>
                      <td className="px-4 py-3">superadmin@flowreach.ai</td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-400">c4b12a8e...790f</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono text-[11px]">2026-11-24 12:10:05</td>
                      <td className="px-4 py-3"><span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">PROVISIONING</span></td>
                      <td className="px-4 py-3 font-medium">TENANT_PROVISIONED</td>
                      <td className="px-4 py-3">system_daemon</td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-400">e278f912...ab4c</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Fallback for other navigation tabs */}
          {['organisations', 'access_control', 'commissions', 'tax_rules', 'data_residency', 'entitlements'].includes(activeTab) && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <Globe className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900 capitalize">{activeTab.replace('_', ' ')} Management</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Configured and managed via FlowReach AI Global Multi-Tenant API (`/api/v1/global-saas/{activeTab}`). Enforcing server-side isolation and RBAC.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
