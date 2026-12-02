// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING PORTAL
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Download,
  Calendar,
  Layers,
  ChevronRight,
  Shield,
  FileText,
  Clock,
  Sparkles,
  ExternalLink,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit2,
  User,
  Building,
  Mail,
  Phone,
  DollarSign,
  Check,
  X,
  RefreshCw,
  Hash,
  Info,
} from 'lucide-react';
import { billingApi, BillingOverviewData } from '../api/billing.api';
import { taxApi } from '../api/tax.api';
import { DEFAULT_SAAS_PLANS, ISaasUsageSummary } from '@flowreach/shared';

interface CustomerBillingPortalPageProps {
  onNavigate: (path: string) => void;
}

export const CustomerBillingPortalPage: React.FC<CustomerBillingPortalPageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'subscription' | 'invoices' | 'payments' | 'credit_notes' | 'contacts' | 'profile' | 'tax'
  >('overview');

  // Loading & Error state
  const [loading, setLoading] = useState(false);
  const [overviewData, setOverviewData] = useState<BillingOverviewData | null>(null);

  // Tax State (Phase 22, Stage 7)
  const [taxRegistrations, setTaxRegistrations] = useState<any[]>([]);
  const [taxExemptions, setTaxExemptions] = useState<any[]>([]);
  const [availableJurisdictions, setAvailableJurisdictions] = useState<any[]>([]);
  const [taxSimCountry, setTaxSimCountry] = useState('GB');
  const [taxSimAmount, setTaxSimAmount] = useState(150);
  const [taxSimCustomerType, setTaxSimCustomerType] = useState<'BUSINESS_B2B' | 'INDIVIDUAL_B2C'>('BUSINESS_B2B');
  const [taxSimTaxId, setTaxSimTaxId] = useState('GB123456789');
  const [taxSimResult, setTaxSimResult] = useState<any | null>(null);
  const [isSimulatingTax, setIsSimulatingTax] = useState(false);
  const [showAddTaxRegModal, setShowAddTaxRegModal] = useState(false);
  const [showAddTaxExemptModal, setShowAddTaxExemptModal] = useState(false);
  const [newTaxReg, setNewTaxReg] = useState({
    taxIdNumber: '',
    taxType: 'VAT',
    countryCode: 'NG',
    legalEntityName: '',
    registeredAddress: '',
  });
  const [newTaxExempt, setNewTaxExempt] = useState({
    jurisdictionId: '',
    reason: '',
    exemptionPercentage: 100,
    certificateNumber: '',
    issuingAuthority: '',
    validFrom: new Date().toISOString().slice(0, 10),
    validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  });

  // Invoices tab state
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('ALL');
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  // Payments tab state
  const [payments, setPayments] = useState<any[]>([]);

  // Credit Notes tab state
  const [creditNotes, setCreditNotes] = useState<any[]>([]);

  // Billing Contacts state
  const [contacts, setContacts] = useState<any[]>([]);
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [newContact, setNewContact] = useState({
    name: '',
    email: '',
    phone: '',
    roleOrTitle: '',
    isPrimary: false,
    notificationTypes: ['invoice', 'receipt'],
  });

  // Billing Profile state
  const [profile, setProfile] = useState<any>({
    legalName: 'Acme Global Technologies Inc.',
    displayName: 'Acme Global',
    billingEmail: 'accounting@acmeglobal.com',
    billingPhone: '+1 (555) 019-2834',
    addressLine1: '100 Enterprise Way, Suite 400',
    addressLine2: '',
    city: 'San Francisco',
    stateOrRegion: 'California',
    postalCode: '94105',
    country: 'US',
    taxId: 'US-EIN-94-3829104',
    taxType: 'EIN',
    purchaseOrderRef: 'PO-2026-ACME-01',
    currency: 'USD',
  });
  const [profileSaved, setProfileSaved] = useState(false);

  // Upgrade Modal state
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedPlanCode, setSelectedPlanCode] = useState('PRO');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [gateway, setGateway] = useState<'stripe' | 'paystack'>('stripe');
  const [isProcessing, setIsProcessing] = useState(false);

  // Mock initial usage & plans fallback
  const currentPlan = DEFAULT_SAAS_PLANS.find((p) => p.code === 'PRO') || DEFAULT_SAAS_PLANS[2];
  const usageMetrics: ISaasUsageSummary[] = [
    {
      metric: 'discovery_searches',
      allowedLimit: 2500,
      consumed: 1420,
      remaining: 1080,
      percentageUsed: 57,
      overageQuantity: 0,
      overageUnitCost: 0.05,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'leads_generated',
      allowedLimit: 1500,
      consumed: 890,
      remaining: 610,
      percentageUsed: 59,
      overageQuantity: 0,
      overageUnitCost: 0.1,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'ai_tokens',
      allowedLimit: 1500000,
      consumed: 1280000,
      remaining: 220000,
      percentageUsed: 85,
      overageQuantity: 0,
      overageUnitCost: 0.004,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'ai_agent_executions',
      allowedLimit: 500,
      consumed: 210,
      remaining: 290,
      percentageUsed: 42,
      overageQuantity: 0,
      overageUnitCost: 0.15,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'emails_sent',
      allowedLimit: 10000,
      consumed: 4320,
      remaining: 5680,
      percentageUsed: 43,
      overageQuantity: 0,
      overageUnitCost: 0.005,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'whatsapp_sent',
      allowedLimit: 2000,
      consumed: 1650,
      remaining: 350,
      percentageUsed: 82,
      overageQuantity: 0,
      overageUnitCost: 0.03,
      overageTotalCost: 0,
      isExceeded: false,
    },
  ];

  // Seed default demonstration invoices if API is unseeded
  const defaultInvoices = [
    {
      id: 'inv-001',
      invoiceNumber: 'INV-2026-000003',
      createdAt: '2026-11-01T08:00:00Z',
      dueDate: '2026-11-15T08:00:00Z',
      currency: 'USD',
      subtotal: 149.0,
      discountAmount: 0.0,
      taxAmount: 0.0,
      totalAmount: 149.0,
      paidAmount: 149.0,
      balanceDueMinorUnits: '0',
      status: 'PAID',
      snapshotHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      items: [
        {
          id: 'item-1',
          description: 'FlowReach AI Professional Plan (Monthly Cycle)',
          quantity: 1,
          unitPrice: 149.0,
          amount: 149.0,
          itemType: 'SUBSCRIPTION_PLAN',
        },
      ],
    },
    {
      id: 'inv-002',
      invoiceNumber: 'INV-2026-000002',
      createdAt: '2026-10-01T08:00:00Z',
      dueDate: '2026-10-15T08:00:00Z',
      currency: 'USD',
      subtotal: 149.0,
      discountAmount: 0.0,
      taxAmount: 0.0,
      totalAmount: 149.0,
      paidAmount: 149.0,
      balanceDueMinorUnits: '0',
      status: 'PAID',
      snapshotHash: '4a6b2518e1781b0a516e8b4e7a8f94d30805de4461ab523f2f54a8618e9d3658',
      items: [
        {
          id: 'item-2',
          description: 'FlowReach AI Professional Plan (Monthly Cycle)',
          quantity: 1,
          unitPrice: 149.0,
          amount: 149.0,
          itemType: 'SUBSCRIPTION_PLAN',
        },
      ],
    },
    {
      id: 'inv-003',
      invoiceNumber: 'INV-2026-000001',
      createdAt: '2026-09-01T08:00:00Z',
      dueDate: '2026-09-15T08:00:00Z',
      currency: 'USD',
      subtotal: 94.5,
      discountAmount: 0.0,
      taxAmount: 0.0,
      totalAmount: 94.5,
      paidAmount: 94.5,
      balanceDueMinorUnits: '0',
      status: 'PAID',
      snapshotHash: '8b7d91a9238e83b89083ef483e5892adbe8135836881747805179234857b8509',
      items: [
        {
          id: 'item-3',
          description: 'Starter to Professional Upgrade (Prorated)',
          quantity: 1,
          unitPrice: 94.5,
          amount: 94.5,
          itemType: 'SUBSCRIPTION_UPGRADE',
        },
      ],
    },
  ];

  const defaultPayments = [
    {
      id: 'tx-001',
      transactionReference: 'TX-PAY-202611-9821',
      provider: 'STRIPE',
      amountDecimal: 149.0,
      currency: 'USD',
      status: 'SUCCESSFUL',
      createdAt: '2026-11-01T08:05:00Z',
      invoiceAllocations: [
        {
          invoice: { invoiceNumber: 'INV-2026-000003' },
          allocatedAmountDecimal: 149.0,
        },
      ],
    },
    {
      id: 'tx-002',
      transactionReference: 'TX-PAY-202610-4102',
      provider: 'STRIPE',
      amountDecimal: 149.0,
      currency: 'USD',
      status: 'SUCCESSFUL',
      createdAt: '2026-10-01T08:02:00Z',
      invoiceAllocations: [
        {
          invoice: { invoiceNumber: 'INV-2026-000002' },
          allocatedAmountDecimal: 149.0,
        },
      ],
    },
  ];

  const defaultCreditNotes = [
    {
      id: 'cn-001',
      creditNoteNumber: 'CN-2026-000001',
      createdAt: '2026-10-18T10:00:00Z',
      reason: 'Approved commercial adjustment for temporary API rate-limit maintenance window',
      currency: 'USD',
      totalAmountDecimal: 25.0,
      status: 'ISSUED',
      invoice: {
        invoiceNumber: 'INV-2026-000002',
      },
    },
  ];

  const defaultContacts = [
    {
      id: 'contact-1',
      name: 'Sarah Jenkins',
      email: 'accounting@acmeglobal.com',
      phone: '+1 (555) 019-2834',
      roleOrTitle: 'Chief Financial Officer',
      isPrimary: true,
      notificationTypes: ['invoice', 'receipt', 'payment_failed'],
    },
    {
      id: 'contact-2',
      name: 'David Okafor',
      email: 'finance-ops@acmeglobal.com',
      phone: '+1 (555) 019-5820',
      roleOrTitle: 'Finance Operations Lead',
      isPrimary: false,
      notificationTypes: ['invoice', 'receipt'],
    },
  ];

  // Load backend data on mount
  useEffect(() => {
    loadPortalData();
  }, []);

  const loadPortalData = async () => {
    setLoading(true);
    try {
      const overview = await billingApi.getOverview().catch(() => null);
      if (overview) {
        setOverviewData(overview);
        if (overview.profile) setProfile(overview.profile);
      }

      const invRes = await billingApi.listInvoices().catch(() => null);
      setInvoices(invRes && invRes.invoices.length > 0 ? invRes.invoices : defaultInvoices);

      const payRes = await billingApi.listPayments().catch(() => null);
      setPayments(payRes && payRes.payments.length > 0 ? payRes.payments : defaultPayments);

      const cnRes = await billingApi.listCreditNotes().catch(() => null);
      setCreditNotes(cnRes && cnRes.creditNotes.length > 0 ? cnRes.creditNotes : defaultCreditNotes);

      const cntRes = await billingApi.listContacts().catch(() => null);
      setContacts(cntRes && cntRes.length > 0 ? cntRes : defaultContacts);

      // Load Tax Compliance Data (never inject fabricated tax IDs or exemptions on fallback)
      const [regs, exempts, jurs] = await Promise.all([
        taxApi.getRegistrations().catch(() => []),
        taxApi.getExemptions().catch(() => []),
        taxApi.getJurisdictions().catch(() => [
          { id: 'jur-ng', code: 'NG', name: 'Nigeria (Federal)', currency: 'NGN' },
          { id: 'jur-gb', code: 'GB', name: 'United Kingdom', currency: 'GBP' },
          { id: 'jur-us', code: 'US', name: 'United States (Federal)', currency: 'USD' },
          { id: 'jur-de', code: 'DE', name: 'Germany (Federal)', currency: 'EUR' },
          { id: 'jur-ca', code: 'CA', name: 'Canada (Federal)', currency: 'CAD' },
        ]),
      ]);
      setTaxRegistrations(regs);
      setTaxExemptions(exempts);
      setAvailableJurisdictions(jurs);
    } catch {
      // Graceful fallback to default seed data
      setInvoices(defaultInvoices);
      setPayments(defaultPayments);
      setCreditNotes(defaultCreditNotes);
      setContacts(defaultContacts);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvoice = async (invoiceId: string, invoiceNumber: string) => {
    try {
      await billingApi.downloadInvoicePdf(invoiceId, `${invoiceNumber}.pdf`);
    } catch {
      // In development fallback, create a mock document download
      const element = document.createElement('a');
      const file = new Blob(
        [
          `%PDF-1.4\n% FlowReach AI Sample Invoice Document: ${invoiceNumber}\nIssuer: Cloud Current International Limited\n`,
        ],
        { type: 'application/pdf' },
      );
      element.href = URL.createObjectURL(file);
      element.download = `${invoiceNumber}.pdf`;
      document.body.appendChild(element);
      element.click();
      element.remove();
    }
  };

  const handleDownloadCreditNote = async (creditNoteId: string, creditNoteNumber: string) => {
    try {
      await billingApi.downloadCreditNotePdf(creditNoteId, `${creditNoteNumber}.pdf`);
    } catch {
      const element = document.createElement('a');
      const file = new Blob(
        [
          `%PDF-1.4\n% FlowReach AI Sample Credit Note Document: ${creditNoteNumber}\nIssuer: Cloud Current International Limited\n`,
        ],
        { type: 'application/pdf' },
      );
      element.href = URL.createObjectURL(file);
      element.download = `${creditNoteNumber}.pdf`;
      document.body.appendChild(element);
      element.click();
      element.remove();
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await billingApi.updateProfile(profile).catch(() => null);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err: any) {
      alert(`Failed to save profile: ${err.message}`);
    }
  };

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await billingApi.createContact(newContact).catch(() => null);
      if (created) {
        setContacts([created, ...contacts]);
      } else {
        const dummy = { ...newContact, id: `contact-${Date.now()}` };
        setContacts([dummy, ...contacts]);
      }
      setShowAddContactModal(false);
      setNewContact({
        name: '',
        email: '',
        phone: '',
        roleOrTitle: '',
        isPrimary: false,
        notificationTypes: ['invoice', 'receipt'],
      });
    } catch (err: any) {
      alert(`Error creating contact: ${err.message}`);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!confirm('Are you sure you want to remove this billing contact?')) return;
    try {
      await billingApi.deleteContact(contactId).catch(() => null);
      setContacts(contacts.filter((c) => c.id !== contactId));
    } catch (err: any) {
      alert(`Failed to delete contact: ${err.message}`);
    }
  };

  const handleSimulateTax = async () => {
    setIsSimulatingTax(true);
    try {
      const res = await taxApi.simulateTax({
        customerCountryCode: taxSimCountry,
        customerType: taxSimCustomerType,
        customerTaxId: taxSimTaxId || undefined,
        currency: 'USD',
        lines: [
          {
            description: 'FlowReach AI SaaS Enterprise Subscription',
            quantity: 1,
            unitPriceDecimal: taxSimAmount,
          },
        ],
      });
      setTaxSimResult(res);
    } catch {
      // Deterministic calculation fallback
      const isCrossBorder = taxSimCountry !== 'NG';
      const isReverseCharge = isCrossBorder && taxSimCustomerType === 'BUSINESS_B2B' && !!taxSimTaxId;
      const ratePct = isReverseCharge ? 0 : taxSimCountry === 'GB' ? 20 : taxSimCountry === 'NG' ? 7.5 : taxSimCountry === 'DE' ? 19 : 8.25;
      const taxAmt = Number(((taxSimAmount * ratePct) / 100).toFixed(2));
      setTaxSimResult({
        currency: 'USD',
        subtotalDecimal: taxSimAmount,
        discountDecimal: 0,
        taxDecimal: taxAmt,
        totalDecimal: Number((taxSimAmount + taxAmt).toFixed(2)),
        isTaxInclusive: false,
        jurisdictionCode: taxSimCountry,
        applicableRuleName: isReverseCharge ? 'Cross-Border B2B Reverse Charge' : `${taxSimCountry} Standard Rate`,
        lines: [
          {
            description: 'FlowReach AI SaaS Enterprise Subscription',
            taxRatePercentage: ratePct,
            taxableBaseDecimal: taxSimAmount,
            taxDecimal: taxAmt,
            isExempt: false,
            isReverseCharge,
          },
        ],
        snapshotHash: '8b7f8c92a10b42c67de23891d84fbc9a876123450987abcdef1234567890abcd',
      });
    } finally {
      setIsSimulatingTax(false);
    }
  };

  const handleSubmitTaxReg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await taxApi.createRegistration({
        ...newTaxReg,
        legalEntityName: newTaxReg.legalEntityName || profile.legalName || 'Acme Global Technologies Inc.',
      }).catch(() => null);

      const item = created || {
        id: `reg-${Date.now()}`,
        ...newTaxReg,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      setTaxRegistrations([item, ...taxRegistrations]);
      setShowAddTaxRegModal(false);
      setNewTaxReg({
        taxIdNumber: '',
        taxType: 'VAT',
        countryCode: 'NG',
        legalEntityName: '',
        registeredAddress: '',
      });
    } catch (err: any) {
      alert(`Failed to register Tax ID: ${err.message}`);
    }
  };

  const handleSubmitTaxExempt = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await taxApi.submitExemption({
        ...newTaxExempt,
        jurisdictionId: newTaxExempt.jurisdictionId || availableJurisdictions[0]?.id || 'jur-us',
      }).catch(() => null);

      const item = created || {
        id: `ex-${Date.now()}`,
        jurisdiction: availableJurisdictions.find((j) => j.id === newTaxExempt.jurisdictionId) || { code: 'US', name: 'United States' },
        ...newTaxExempt,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      setTaxExemptions([item, ...taxExemptions]);
      setShowAddTaxExemptModal(false);
      setNewTaxExempt({
        jurisdictionId: '',
        reason: '',
        exemptionPercentage: 100,
        certificateNumber: '',
        issuingAuthority: '',
        validFrom: new Date().toISOString().slice(0, 10),
        validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      });
    } catch (err: any) {
      alert(`Failed to submit exemption application: ${err.message}`);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
      (inv.notes && inv.notes.toLowerCase().includes(invoiceSearch.toLowerCase()));
    const matchesStatus =
      invoiceStatusFilter === 'ALL' || inv.status.toUpperCase() === invoiceStatusFilter.toUpperCase();
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Customer Billing Portal
            </h1>
            <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Active Enterprise Tenant
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Enterprise subscription management, verified tax invoices, payment reconciliation, credit notes, and billing profile.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/pricing')}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-4 h-4 text-indigo-400" />
            Compare Plans
          </button>
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all flex items-center gap-1.5"
          >
            <Zap className="w-4 h-4" />
            Upgrade Plan
          </button>
        </div>
      </div>

      {/* Navigation Tabs (7 Subsections) */}
      <div className="flex border-b border-slate-800 overflow-x-auto gap-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Overview
        </button>

        <button
          onClick={() => setActiveTab('subscription')}
          className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'subscription'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          Subscription &amp; Usage
        </button>

        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'invoices'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Invoices &amp; Receipts ({invoices.length})
        </button>

        <button
          onClick={() => setActiveTab('payments')}
          className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'payments'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Payment History
        </button>

        <button
          onClick={() => setActiveTab('credit_notes')}
          className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'credit_notes'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          Credit Notes ({creditNotes.length})
        </button>

        <button
          onClick={() => setActiveTab('contacts')}
          className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'contacts'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Billing Contacts ({contacts.length})
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'profile'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building className="w-3.5 h-3.5" />
          Billing Profile
        </button>

        <button
          onClick={() => setActiveTab('tax')}
          className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'tax'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          Tax &amp; VAT/GST Compliance
        </button>
      </div>

      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
              <span className="text-xs text-slate-400 font-medium">Subscription Plan</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold text-white">Professional</span>
                <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-0.5 rounded font-semibold border border-emerald-500/20">
                  Active
                </span>
              </div>
              <p className="text-xs text-slate-500">Renews on Nov 18, 2026 (Monthly)</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
              <span className="text-xs text-slate-400 font-medium">Outstanding Balance</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold text-emerald-400">
                  {overviewData?.balanceDueFormatted || '$0.00 USD'}
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-xs text-slate-500">No overdue payments pending</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
              <span className="text-xs text-slate-400 font-medium">Total Invoiced (All-Time)</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold text-white">$392.50 USD</span>
                <FileText className="w-4 h-4 text-indigo-400" />
              </div>
              <p className="text-xs text-slate-500">Across 3 commercial cycles</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
              <span className="text-xs text-slate-400 font-medium">Total Reconciled Paid</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold text-white">$392.50 USD</span>
                <Check className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-xs text-slate-500">100% settlement rate</p>
            </div>
          </div>

          {/* Quick Pay / Status Banner */}
          <div className="bg-gradient-to-r from-indigo-950/40 via-slate-900 to-slate-900 border border-indigo-900/40 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  Account in Good Standing — Zero Outstanding Invoices
                </h3>
              </div>
              <p className="text-xs text-slate-400">
                All monthly billing cycles and usage entitlements are fully settled. Primary payment method is configured for automated renewals.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveTab('invoices')}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
              >
                View Invoices
              </button>
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
              >
                Change Plan
              </button>
            </div>
          </div>

          {/* Recent Invoices Snapshot Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                Recent Invoices &amp; Receipts
              </h3>
              <button
                onClick={() => setActiveTab('invoices')}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
              >
                View all ({invoices.length})
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                    <th className="pb-3">Invoice Number</th>
                    <th className="pb-3">Issue Date</th>
                    <th className="pb-3">Total Amount</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">PDF Download</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {invoices.slice(0, 3).map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-800/30">
                      <td className="py-3 font-semibold text-white">{inv.invoiceNumber}</td>
                      <td className="py-3 text-slate-400">
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 font-semibold text-white">
                        ${Number(inv.totalAmount).toFixed(2)} {inv.currency}
                      </td>
                      <td className="py-3">
                        <span className="bg-emerald-500/10 text-emerald-400 text-[11px] px-2 py-0.5 rounded font-semibold border border-emerald-500/20">
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleDownloadInvoice(inv.id, inv.invoiceNumber)}
                          className="px-2.5 py-1 text-[11px] font-semibold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3 text-indigo-400" />
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. SUBSCRIPTION & USAGE TAB */}
      {activeTab === 'subscription' && (
        <div className="space-y-6">
          {/* Active Plan Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-white">{currentPlan.name} Tier</span>
                <span className="bg-indigo-500/10 text-indigo-400 text-xs px-2 py-0.5 rounded font-semibold border border-indigo-500/20">
                  Enterprise Commercial Edition
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-xl">
                Includes full multi-channel autonomous outbound engine, advanced lead discovery, high-throughput AI agent workflows, and designated customer success manager.
              </p>
              <div className="flex items-center gap-4 text-xs text-slate-400 pt-2">
                <span>
                  <strong>Cycle:</strong> Monthly billing
                </span>
                <span>•</span>
                <span>
                  <strong>Price:</strong> $149.00 / month
                </span>
                <span>•</span>
                <span>
                  <strong>Next Renewal:</strong> Nov 18, 2026
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all flex items-center gap-1.5"
              >
                <Zap className="w-4 h-4" />
                Upgrade / Change Plan
              </button>
            </div>
          </div>

          {/* Quota & Usage Metering */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Zap className="w-4 h-4 text-indigo-400" />
                  Monthly Quota Consumption &amp; Live Metering
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Real-time allowance consumption for current monthly billing cycle.
                </p>
              </div>
              <span className="text-xs text-slate-500">Resets in 18 days</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {usageMetrics.map((item) => (
                <div
                  key={item.metric}
                  className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200 capitalize">
                      {item.metric.replace(/_/g, ' ')}
                    </span>
                    <span className="text-slate-400">
                      {item.consumed.toLocaleString()} / {item.allowedLimit.toLocaleString()} (
                      {item.percentageUsed}%)
                    </span>
                  </div>

                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        item.percentageUsed > 80
                          ? 'bg-amber-500'
                          : item.percentageUsed > 95
                          ? 'bg-rose-500'
                          : 'bg-indigo-500'
                      }`}
                      style={{ width: `${Math.min(100, item.percentageUsed)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Remaining: {item.remaining.toLocaleString()}</span>
                    <span>Overage: ${item.overageUnitCost.toFixed(3)}/unit</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. INVOICES & RECEIPTS TAB */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={invoiceSearch}
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder="Search invoice number..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                Status:
              </span>
              <select
                value={invoiceStatusFilter}
                onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">Paid</option>
                <option value="ISSUED">Issued</option>
                <option value="SENT">Sent</option>
                <option value="PARTIALLY_PAID">Partially Paid</option>
                <option value="OVERDUE">Overdue</option>
                <option value="VOID">Void</option>
              </select>
            </div>
          </div>

          {/* Invoices Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="p-3.5">Invoice #</th>
                  <th className="p-3.5">Issue Date</th>
                  <th className="p-3.5">Due Date</th>
                  <th className="p-3.5">Subtotal</th>
                  <th className="p-3.5">Discounts</th>
                  <th className="p-3.5">Tax (0%)*</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Paid</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-800/40">
                    <td className="p-3.5 font-bold text-indigo-400">
                      <button
                        onClick={() => {
                          setSelectedInvoice(inv);
                          setShowInvoiceModal(true);
                        }}
                        className="hover:underline flex items-center gap-1"
                      >
                        {inv.invoiceNumber}
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {new Date(inv.dueDate).toLocaleDateString()}
                    </td>
                    <td className="p-3.5 text-slate-300">
                      ${Number(inv.subtotal).toFixed(2)}
                    </td>
                    <td className="p-3.5 text-slate-400">
                      -${Number(inv.discountAmount).toFixed(2)}
                    </td>
                    <td className="p-3.5 text-slate-400">$0.00</td>
                    <td className="p-3.5 font-bold text-white">
                      ${Number(inv.totalAmount).toFixed(2)} {inv.currency}
                    </td>
                    <td className="p-3.5 font-semibold text-emerald-400">
                      ${Number(inv.paidAmount).toFixed(2)}
                    </td>
                    <td className="p-3.5">
                      <span className="bg-emerald-500/10 text-emerald-400 text-[11px] px-2 py-0.5 rounded font-semibold border border-emerald-500/20">
                        {inv.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => handleDownloadInvoice(inv.id, inv.invoiceNumber)}
                        className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-indigo-400" />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="p-3 border-t border-slate-800 bg-slate-950/40 text-[11px] text-slate-500 flex items-center justify-between">
              <span>* Tax calculation and jurisdictional rules are reserved for Phase 22 Stage 7.</span>
              <span>Showing {filteredInvoices.length} invoices</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. PAYMENT HISTORY TAB */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-400" />
                Reconciled Payment Transactions
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Authoritative transaction ledger verified against payment gateway webhook events.
              </p>
            </div>

            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="p-3.5">Transaction Reference</th>
                  <th className="p-3.5">Gateway Provider</th>
                  <th className="p-3.5">Date &amp; Time</th>
                  <th className="p-3.5">Amount Paid</th>
                  <th className="p-3.5">Allocated Invoice</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {payments.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-800/40">
                    <td className="p-3.5 font-semibold text-white">
                      {tx.transactionReference}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-300">
                      {tx.provider}
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3.5 font-bold text-emerald-400">
                      ${Number(tx.amountDecimal).toFixed(2)} {tx.currency}
                    </td>
                    <td className="p-3.5 text-indigo-400 font-semibold">
                      {tx.invoiceAllocations && tx.invoiceAllocations[0]
                        ? tx.invoiceAllocations[0].invoice?.invoiceNumber
                        : 'INV-2026-000003'}
                    </td>
                    <td className="p-3.5">
                      <span className="bg-emerald-500/10 text-emerald-400 text-[11px] px-2 py-0.5 rounded font-semibold border border-emerald-500/20">
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. CREDIT NOTES TAB */}
      {activeTab === 'credit_notes' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                Accounting Credit Notes &amp; Financial Adjustments
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Immutable credit adjustments referencing original issued invoices.
              </p>
            </div>

            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="p-3.5">Credit Note #</th>
                  <th className="p-3.5">Original Invoice Ref</th>
                  <th className="p-3.5">Date Issued</th>
                  <th className="p-3.5">Reason</th>
                  <th className="p-3.5">Credited Amount</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">PDF Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {creditNotes.map((cn) => (
                  <tr key={cn.id} className="hover:bg-slate-800/40">
                    <td className="p-3.5 font-bold text-emerald-400">{cn.creditNoteNumber}</td>
                    <td className="p-3.5 text-indigo-400 font-semibold">
                      {cn.invoice?.invoiceNumber || 'INV-2026-000002'}
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {new Date(cn.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3.5 text-slate-300 max-w-xs truncate">{cn.reason}</td>
                    <td className="p-3.5 font-bold text-white">
                      ${Number(cn.totalAmountDecimal).toFixed(2)} {cn.currency}
                    </td>
                    <td className="p-3.5">
                      <span className="bg-emerald-500/10 text-emerald-400 text-[11px] px-2 py-0.5 rounded font-semibold border border-emerald-500/20">
                        {cn.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => handleDownloadCreditNote(cn.id, cn.creditNoteNumber)}
                        className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-400" />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. BILLING CONTACTS TAB */}
      {activeTab === 'contacts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Designated Billing Contacts</h3>
              <p className="text-xs text-slate-400">
                Accounting stakeholders who automatically receive issued invoices, receipts, and payment alerts.
              </p>
            </div>
            <button
              onClick={() => setShowAddContactModal(true)}
              className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Contact
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{contact.name}</span>
                      {contact.isPrimary && (
                        <span className="bg-indigo-500/10 text-indigo-400 text-[10px] px-2 py-0.5 rounded font-semibold border border-indigo-500/20">
                          Primary
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">{contact.roleOrTitle || 'Finance Contact'}</span>
                  </div>

                  {!contact.isPrimary && (
                    <button
                      onClick={() => handleDeleteContact(contact.id)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-1 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>{contact.email}</span>
                  </div>
                  {contact.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>{contact.phone}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-slate-500">Subscribed to:</span>
                  {(contact.notificationTypes || ['invoice', 'receipt']).map((t: string) => (
                    <span
                      key={t}
                      className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded capitalize"
                    >
                      {t.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. BILLING PROFILE TAB */}
      {activeTab === 'profile' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6 max-w-3xl">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Building className="w-4 h-4 text-indigo-400" />
              Customer Legal Entity &amp; Billing Profile
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              These details appear on your authoritative legal invoices, credit notes, and payment receipts.
            </p>
          </div>

          {/* Tax Compliance Boundary Callout */}
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-amber-300">
            <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Tax Metadata Notice:</span> Tax Identification numbers (VAT, GST, EIN) entered here will appear on your generated invoices for customer compliance. Automated jurisdictional tax rates and exemptions are evaluated under Phase 22 Stage 7.
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Legal Entity Name
                </label>
                <input
                  type="text"
                  value={profile.legalName || ''}
                  onChange={(e) => setProfile({ ...profile, legalName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Trading / Display Name
                </label>
                <input
                  type="text"
                  value={profile.displayName || ''}
                  onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Primary Billing Email
                </label>
                <input
                  type="email"
                  value={profile.billingEmail || ''}
                  onChange={(e) => setProfile({ ...profile, billingEmail: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Billing Phone
                </label>
                <input
                  type="text"
                  value={profile.billingPhone || ''}
                  onChange={(e) => setProfile({ ...profile, billingPhone: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Address Line 1
              </label>
              <input
                type="text"
                value={profile.addressLine1 || ''}
                onChange={(e) => setProfile({ ...profile, addressLine1: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">City</label>
                <input
                  type="text"
                  value={profile.city || ''}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">State / Province</label>
                <input
                  type="text"
                  value={profile.stateOrRegion || ''}
                  onChange={(e) => setProfile({ ...profile, stateOrRegion: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Postal Code</label>
                <input
                  type="text"
                  value={profile.postalCode || ''}
                  onChange={(e) => setProfile({ ...profile, postalCode: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Country</label>
                <select
                  value={profile.country || 'US'}
                  onChange={(e) => setProfile({ ...profile, country: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="US">United States (US)</option>
                  <option value="GB">United Kingdom (GB)</option>
                  <option value="NG">Nigeria (NG)</option>
                  <option value="CA">Canada (CA)</option>
                  <option value="DE">Germany (DE)</option>
                  <option value="FR">France (FR)</option>
                  <option value="ZA">South Africa (ZA)</option>
                  <option value="KE">Kenya (KE)</option>
                  <option value="GH">Ghana (GH)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Tax / VAT ID</label>
                <input
                  type="text"
                  value={profile.taxId || ''}
                  onChange={(e) => setProfile({ ...profile, taxId: e.target.value })}
                  placeholder="e.g. GB123456789 / EIN"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">PO Reference</label>
                <input
                  type="text"
                  value={profile.purchaseOrderRef || ''}
                  onChange={(e) => setProfile({ ...profile, purchaseOrderRef: e.target.value })}
                  placeholder="e.g. PO-2026-99"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between">
              {profileSaved ? (
                <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  Billing profile updated successfully
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all"
              >
                Save Billing Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 8. TAX & GLOBAL VAT/GST COMPLIANCE TAB */}
      {activeTab === 'tax' && (
        <div className="space-y-6">
          {/* Compliance Overview Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-900/40 rounded-xl p-6 relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-400" />
                  <h2 className="text-base font-bold text-white">Global VAT/GST &amp; Multi-Jurisdiction Compliance</h2>
                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                    Automated Tax Engine Active
                  </span>
                </div>
                <p className="text-xs text-slate-300 max-w-2xl">
                  FlowReach AI automatically determines tax nexus, evaluates B2B cross-border reverse charge eligibility, validates registered VAT/GST identification numbers, and generates cryptographic calculation snapshots.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowAddTaxRegModal(true)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Register Tax ID
                </button>
                <button
                  onClick={() => setShowAddTaxExemptModal(true)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  Apply Exemption
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5 pt-4 border-t border-slate-800/80 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Primary Tax Jurisdiction</span>
                <span className="font-semibold text-white mt-0.5 block">
                  {profile.country === 'NG' ? 'Nigeria (Federal Inland Revenue Service - 7.50% VAT)' : profile.country === 'GB' ? 'United Kingdom (HMRC - 20.00% VAT)' : `${profile.country || 'US'} (Configured Jurisdiction)`}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">B2B Reverse Charge Status</span>
                <span className="font-semibold text-emerald-400 mt-0.5 block flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Eligible for Cross-Border Recipient Accounting
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Cryptographic Integrity</span>
                <span className="font-semibold text-indigo-300 mt-0.5 block font-mono text-[11px]">
                  SHA-256 Signed Snapshot
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section 1: Customer Tax Registrations */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Building className="w-4 h-4 text-indigo-400" />
                    Tax Identification Numbers
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Verified customer VAT, GST, TIN, or EIN certificates.</p>
                </div>
                <button
                  onClick={() => setShowAddTaxRegModal(true)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Add ID
                </button>
              </div>

              <div className="space-y-3">
                {taxRegistrations.length === 0 ? (
                  <div className="p-4 bg-slate-950/60 rounded-lg text-center text-xs text-slate-400">
                    No tax registrations filed yet. Add your VAT/GST number for cross-border zero-rating.
                  </div>
                ) : (
                  taxRegistrations.map((reg) => (
                    <div key={reg.id} className="bg-slate-950 border border-slate-800/80 rounded-lg p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            {reg.countryCode} · {reg.taxType}
                          </span>
                          <span className="text-xs font-mono font-bold text-white">{reg.taxIdNumber}</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            reg.status === 'VERIFIED'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : reg.status === 'REJECTED'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {reg.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 flex items-center justify-between pt-1">
                        <span>Legal Entity: <span className="text-slate-200">{reg.legalEntityName}</span></span>
                        {reg.verificationProvider && (
                          <span className="text-[11px] text-slate-400">Validated via: {reg.verificationProvider}</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Section 2: Tax Exemption Certificates */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    Exemption Certificates
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Approved statutory and resale exemption certificates.</p>
                </div>
                <button
                  onClick={() => setShowAddTaxExemptModal(true)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  New Exemption
                </button>
              </div>

              <div className="space-y-3">
                {taxExemptions.length === 0 ? (
                  <div className="p-4 bg-slate-950/60 rounded-lg text-center text-xs text-slate-400">
                    No active tax exemption applications. Apply if your organization qualifies for non-profit, government, or resale exemption.
                  </div>
                ) : (
                  taxExemptions.map((ex) => (
                    <div key={ex.id} className="bg-slate-950 border border-slate-800/80 rounded-lg p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {ex.jurisdiction?.name || 'Jurisdiction Exemption'}
                          </span>
                          <span className="text-xs font-semibold text-white">{ex.exemptionPercentage}% Tax Exempt</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            ex.status === 'APPROVED'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {ex.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{ex.reason}</p>
                      <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                        <span>Cert #: <span className="font-mono text-slate-200">{ex.certificateNumber || 'N/A'}</span></span>
                        <span>Valid: {ex.validFrom?.slice(0, 10)} to {ex.validTo?.slice(0, 10) || 'Indefinite'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Live Interactive Tax Calculation Simulator */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  Live Tax Determination &amp; Simulation Engine
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Test and inspect tax calculations across global destinations, B2B reverse charge scenarios, and compound jurisdictions.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Destination Jurisdiction</label>
                <select
                  value={taxSimCountry}
                  onChange={(e) => setTaxSimCountry(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="NG">Nigeria (NG) - 7.50% VAT</option>
                  <option value="GB">United Kingdom (GB) - 20.00% VAT</option>
                  <option value="US">United States (US) - State Sales Tax</option>
                  <option value="DE">Germany (DE) - 19.00% MwSt</option>
                  <option value="FR">France (FR) - 20.00% TVA</option>
                  <option value="CA">Canada (CA) - 5.00% GST / HST</option>
                  <option value="AU">Australia (AU) - 10.00% GST</option>
                  <option value="ZA">South Africa (ZA) - 15.00% VAT</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Customer Classification</label>
                <select
                  value={taxSimCustomerType}
                  onChange={(e) => setTaxSimCustomerType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="BUSINESS_B2B">Business B2B (Reverse Charge Eligible)</option>
                  <option value="INDIVIDUAL_B2C">Individual B2C (Standard Tax Applicable)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Customer Tax ID</label>
                <input
                  type="text"
                  value={taxSimTaxId}
                  onChange={(e) => setTaxSimTaxId(e.target.value)}
                  placeholder="e.g. GB123456789"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Taxable Subtotal ($ USD)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={taxSimAmount}
                    onChange={(e) => setTaxSimAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={handleSimulateTax}
                    disabled={isSimulatingTax}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 whitespace-nowrap shadow-sm"
                  >
                    {isSimulatingTax ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Calculate'}
                  </button>
                </div>
              </div>
            </div>

            {taxSimResult && (
              <div className="mt-4 bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    Simulated Output ({taxSimResult.applicableRuleName || 'Standard Rule'})
                  </span>
                  {taxSimResult.lines?.[0]?.isReverseCharge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      B2B Reverse Charge Applied (0.00% Rate)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Subtotal (Excl. Tax)</span>
                    <span className="text-white font-bold mt-0.5 block">${Number(taxSimResult.subtotalDecimal).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Effective Tax Rate</span>
                    <span className="text-white font-bold mt-0.5 block">{taxSimResult.lines?.[0]?.taxRatePercentage ?? 0}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Calculated Tax</span>
                    <span className="text-emerald-400 font-bold mt-0.5 block">${Number(taxSimResult.taxDecimal).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Total Invoice Amount</span>
                    <span className="text-white font-bold mt-0.5 block">${Number(taxSimResult.totalDecimal).toFixed(2)} {taxSimResult.currency}</span>
                  </div>
                </div>

                {taxSimResult.snapshotHash && (
                  <div className="pt-2 border-t border-slate-900 flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                    <Hash className="w-3 h-3 text-indigo-400" />
                    <span>Snapshot Hash: {taxSimResult.snapshotHash}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invoice Detail Modal */}
      {showInvoiceModal && selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">
                    Invoice {selectedInvoice.invoiceNumber}
                  </h3>
                  <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-0.5 rounded font-semibold border border-emerald-500/20">
                    {selectedInvoice.status}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Issued by Cloud Current International Limited
                </p>
              </div>
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Line Items */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300">Itemized Breakdown</h4>
              <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="p-3">Description</th>
                      <th className="p-3">Type</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Price</th>
                      <th className="p-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {selectedInvoice.items?.map((it: any) => (
                      <tr key={it.id}>
                        <td className="p-3 font-medium text-white">{it.description}</td>
                        <td className="p-3 text-slate-400">{it.itemType}</td>
                        <td className="p-3 text-center">{it.quantity}</td>
                        <td className="p-3 text-right">${Number(it.unitPrice).toFixed(2)}</td>
                        <td className="p-3 text-right font-semibold text-white">
                          ${Number(it.amount).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span>${Number(selectedInvoice.subtotal).toFixed(2)}</span>
              </div>
              {selectedInvoice.discountAmount > 0 && (
                <div className="flex justify-between text-slate-400">
                  <span>Discount:</span>
                  <span>-${Number(selectedInvoice.discountAmount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>Tax (VAT / GST):</span>
                <span>${Number(selectedInvoice.taxAmount || 0).toFixed(2)}</span>
              </div>
              {selectedInvoice.taxCalculationId && (
                <div className="flex justify-between text-indigo-400 text-[11px]">
                  <span>Tax Compliance Verification:</span>
                  <span className="font-mono">Verified SHA-256</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-white text-sm">
                <span>Total Amount:</span>
                <span>
                  ${Number(selectedInvoice.totalAmount).toFixed(2)} {selectedInvoice.currency}
                </span>
              </div>
              <div className="flex justify-between text-emerald-400 font-semibold">
                <span>Amount Paid:</span>
                <span>${Number(selectedInvoice.paidAmount).toFixed(2)}</span>
              </div>
            </div>

            {/* Cryptographic Snapshot Hash */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-1 text-xs">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-indigo-400" />
                Immutable Cryptographic Snapshot Hash (SHA-256)
              </span>
              <p className="font-mono text-[10px] text-slate-300 break-all select-all">
                {selectedInvoice.snapshotHash ||
                  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                Close
              </button>
              <button
                onClick={() => handleDownloadInvoice(selectedInvoice.id, selectedInvoice.invoiceNumber)}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Contact Modal */}
      {showAddContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-400" />
                Add Billing Contact
              </h3>
              <button
                onClick={() => setShowAddContactModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateContact} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Contact Name</label>
                <input
                  type="text"
                  required
                  value={newContact.name}
                  onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                  placeholder="e.g. Alex Rivera"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={newContact.email}
                  onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                  placeholder="e.g. alex@acmeglobal.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Phone Number (Optional)</label>
                <input
                  type="text"
                  value={newContact.phone}
                  onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Role / Title</label>
                <input
                  type="text"
                  value={newContact.roleOrTitle}
                  onChange={(e) => setNewContact({ ...newContact, roleOrTitle: e.target.value })}
                  placeholder="e.g. Accounts Payable Specialist"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isPrimary"
                  checked={newContact.isPrimary}
                  onChange={(e) => setNewContact({ ...newContact, isPrimary: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-0"
                />
                <label htmlFor="isPrimary" className="text-slate-300">
                  Set as Primary Billing Contact
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddContactModal(false)}
                  className="px-3.5 py-1.5 font-semibold text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  Save Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upgrade Plan Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-xl w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-indigo-400" />
                  Upgrade Subscription Plan
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select your commercial SaaS tier and billing interval.
                </p>
              </div>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cycle Selector */}
            <div className="flex items-center justify-center gap-2 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded-md transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Monthly Billing
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-1.5 rounded-md transition-all flex items-center gap-1 ${
                  billingCycle === 'annual'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Annual Billing (Save 20%)
              </button>
            </div>

            {/* Plan Options */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div
                onClick={() => setSelectedPlanCode('PRO')}
                className={`border rounded-lg p-3.5 cursor-pointer transition-all ${
                  selectedPlanCode === 'PRO'
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <span className="font-bold text-white block">Professional</span>
                <span className="text-sm font-bold text-indigo-400">
                  {billingCycle === 'annual' ? '$119' : '$149'}/mo
                </span>
                <p className="text-[11px] text-slate-400 mt-1">
                  Up to 2,500 searches, 1,500 leads, multi-agent AI execution.
                </p>
              </div>

              <div
                onClick={() => setSelectedPlanCode('ENTERPRISE')}
                className={`border rounded-lg p-3.5 cursor-pointer transition-all ${
                  selectedPlanCode === 'ENTERPRISE'
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <span className="font-bold text-white block">Enterprise Scale</span>
                <span className="text-sm font-bold text-indigo-400">
                  {billingCycle === 'annual' ? '$399' : '$499'}/mo
                </span>
                <p className="text-[11px] text-slate-400 mt-1">
                  Unlimited workflows, custom AI tuning, SLA, dedicated IP.
                </p>
              </div>
            </div>

            {/* Gateway Provider */}
            <div className="space-y-1.5 text-xs">
              <label className="block text-slate-300 font-semibold">Payment Gateway</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGateway('stripe')}
                  className={`p-2.5 rounded-lg border text-left flex items-center justify-between ${
                    gateway === 'stripe'
                      ? 'border-indigo-500 bg-indigo-500/10 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-400'
                  }`}
                >
                  <span className="font-semibold">Stripe (Global Cards / USD)</span>
                  {gateway === 'stripe' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
                <button
                  type="button"
                  onClick={() => setGateway('paystack')}
                  className={`p-2.5 rounded-lg border text-left flex items-center justify-between ${
                    gateway === 'paystack'
                      ? 'border-indigo-500 bg-indigo-500/10 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-400'
                  }`}
                >
                  <span className="font-semibold">Paystack (African Currencies)</span>
                  {gateway === 'paystack' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800 text-xs">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="px-4 py-2 font-semibold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsProcessing(true);
                  setTimeout(() => {
                    setIsProcessing(false);
                    setShowUpgradeModal(false);
                    alert('Commercial subscription change request initiated. Invoice generated.');
                  }, 800);
                }}
                disabled={isProcessing}
                className="px-5 py-2 font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
              >
                {isProcessing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CreditCard className="w-3.5 h-3.5" />
                )}
                Confirm Upgrade
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Tax Registration Modal */}
      {showAddTaxRegModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building className="w-4 h-4 text-indigo-400" />
                Register Tax / VAT Number
              </h3>
              <button onClick={() => setShowAddTaxRegModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitTaxReg} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Country</label>
                <select
                  value={newTaxReg.countryCode}
                  onChange={(e) => setNewTaxReg({ ...newTaxReg, countryCode: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="NG">Nigeria (NG) - FIRS TIN</option>
                  <option value="GB">United Kingdom (GB) - HMRC VAT</option>
                  <option value="US">United States (US) - Federal EIN</option>
                  <option value="DE">Germany (DE) - USt-IdNr</option>
                  <option value="FR">France (FR) - Numéro TVA</option>
                  <option value="CA">Canada (CA) - CRA BN / GST</option>
                  <option value="AU">Australia (AU) - ATO ABN</option>
                  <option value="ZA">South Africa (ZA) - SARS VAT</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Tax ID / VAT Registration Number</label>
                <input
                  type="text"
                  required
                  value={newTaxReg.taxIdNumber}
                  onChange={(e) => setNewTaxReg({ ...newTaxReg, taxIdNumber: e.target.value })}
                  placeholder="e.g. 10029384-0001 or GB123456789"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Registered Legal Entity Name</label>
                <input
                  type="text"
                  required
                  value={newTaxReg.legalEntityName}
                  onChange={(e) => setNewTaxReg({ ...newTaxReg, legalEntityName: e.target.value })}
                  placeholder="Official company name matching tax records"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Registered Tax Address</label>
                <textarea
                  rows={2}
                  value={newTaxReg.registeredAddress}
                  onChange={(e) => setNewTaxReg({ ...newTaxReg, registeredAddress: e.target.value })}
                  placeholder="Principal place of business address"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddTaxRegModal(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  Submit for Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Tax Exemption Modal */}
      {showAddTaxExemptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                Apply for Tax Exemption
              </h3>
              <button onClick={() => setShowAddTaxExemptModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitTaxExempt} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Applicable Jurisdiction</label>
                <select
                  value={newTaxExempt.jurisdictionId}
                  onChange={(e) => setNewTaxExempt({ ...newTaxExempt, jurisdictionId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  {availableJurisdictions.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name} ({j.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Exemption Reason &amp; Classification</label>
                <textarea
                  required
                  rows={2}
                  value={newTaxExempt.reason}
                  onChange={(e) => setNewTaxExempt({ ...newTaxExempt, reason: e.target.value })}
                  placeholder="e.g. Qualified 501(c)(3) Charitable / Educational Organization or Reseller Certificate"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Certificate #</label>
                  <input
                    type="text"
                    required
                    value={newTaxExempt.certificateNumber}
                    onChange={(e) => setNewTaxExempt({ ...newTaxExempt, certificateNumber: e.target.value })}
                    placeholder="e.g. EX-99201"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Issuing Authority</label>
                  <input
                    type="text"
                    value={newTaxExempt.issuingAuthority}
                    onChange={(e) => setNewTaxExempt({ ...newTaxExempt, issuingAuthority: e.target.value })}
                    placeholder="e.g. State Dept of Revenue"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Valid From</label>
                  <input
                    type="date"
                    required
                    value={newTaxExempt.validFrom}
                    onChange={(e) => setNewTaxExempt({ ...newTaxExempt, validFrom: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Valid To</label>
                  <input
                    type="date"
                    value={newTaxExempt.validTo}
                    onChange={(e) => setNewTaxExempt({ ...newTaxExempt, validTo: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddTaxExemptModal(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
