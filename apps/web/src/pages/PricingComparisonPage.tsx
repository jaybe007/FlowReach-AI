import React, { useState } from 'react';
import {
  Check,
  Zap,
  Shield,
  Sparkles,
  ArrowRight,
  HelpCircle,
  CreditCard,
  Building,
  Layers,
} from 'lucide-react';
import { DEFAULT_SAAS_PLANS, BILLING_FEATURES } from '@flowreach/shared';

interface PricingComparisonPageProps {
  onNavigate: (path: string) => void;
}

export const PricingComparisonPage: React.FC<PricingComparisonPageProps> = ({ onNavigate }) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  const plans = DEFAULT_SAAS_PLANS;

  return (
    <div className="min-h-screen bg-surface-950 text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto text-center space-y-4 mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          Transparent Enterprise Monetisation &bull; Phase 10
        </div>
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
          Flexible Pricing for High-Growth Sales &amp; AI Automation
        </h1>
        <p className="max-w-2xl mx-auto text-slate-400 text-sm sm:text-base">
          From solo founders discovering target accounts to multinational enterprise sales teams deploying autonomous AI agents.
        </p>

        {/* Billing Cycle Selector */}
        <div className="inline-flex items-center p-1 bg-surface-900 border border-slate-800 rounded-xl mt-6 shadow-inner">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={`px-5 py-2 text-xs font-bold rounded-lg transition-all ${
              billingCycle === 'monthly'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Monthly Billing
          </button>
          <button
            onClick={() => setBillingCycle('annual')}
            className={`px-5 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              billingCycle === 'annual'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Annual Billing
            <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-1.5 py-0.5 rounded-full border border-emerald-500/30 font-extrabold">
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-20">
        {plans.map((plan) => {
          const isPopular = plan.code === 'PRO';
          const isEnterprise = plan.code === 'ENTERPRISE';
          const price = billingCycle === 'annual' ? plan.annualPrice! / 12 : plan.monthlyPrice!;

          return (
            <div
              key={plan.code}
              className={`relative rounded-2xl flex flex-col justify-between p-6 transition-all border ${
                isPopular
                  ? 'bg-gradient-to-b from-brand-950/40 via-surface-900 to-surface-950 border-brand-500/50 shadow-xl shadow-brand-500/10 ring-1 ring-brand-500/30'
                  : 'bg-surface-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-brand-500 to-indigo-500 text-white text-[10px] uppercase tracking-wider font-extrabold px-3 py-1 rounded-full shadow-md">
                  Most Popular
                </div>
              )}

              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-base text-white">{plan.name}</h3>
                </div>
                <p className="text-xs text-slate-400 min-h-[36px] mb-4">
                  {plan.description}
                </p>

                {/* Price Display */}
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-white">
                      ${Math.round(price)}
                    </span>
                    <span className="text-xs text-slate-400">/mo</span>
                  </div>
                  {billingCycle === 'annual' && plan.monthlyPrice! > 0 && (
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Billed annually (${plan.annualPrice}/yr)
                    </p>
                  )}
                  {plan.trialDays! > 0 && (
                    <div className="mt-2 text-[11px] text-brand-400 font-semibold flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      {plan.trialDays}-day free trial included
                    </div>
                  )}
                </div>

                {/* Key Limits */}
                <div className="border-t border-slate-800/80 pt-4 mb-4 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Seats</span>
                    <span className="font-semibold">{plan.limits?.maxUsers} {plan.limits?.maxUsers === 1 ? 'user' : 'users'}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Searches/mo</span>
                    <span className="font-semibold">{plan.limits?.maxDiscoverySearchesMonth?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Leads/mo</span>
                    <span className="font-semibold">{plan.limits?.maxLeadsMonth?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">AI Tokens/mo</span>
                    <span className="font-semibold">{plan.limits?.maxAiTokensMonth ? `${(plan.limits.maxAiTokensMonth / 1000).toLocaleString()}k` : 'None'}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Emails/mo</span>
                    <span className="font-semibold">{plan.limits?.maxEmailsMonth?.toLocaleString()}</span>
                  </div>
                </div>

                {/* Feature Highlights */}
                <div className="space-y-2 mb-6">
                  {plan.features?.slice(0, 5).map((f) => (
                    <div key={f} className="flex items-start gap-2 text-xs text-slate-300">
                      <Check className="w-3.5 h-3.5 text-brand-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-1">{BILLING_FEATURES[f]?.name || f}</span>
                    </div>
                  ))}
                  {plan.features && plan.features.length > 5 && (
                    <p className="text-[10px] text-slate-500 italic pl-5">
                      + {plan.features.length - 5} more features
                    </p>
                  )}
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => onNavigate('/billing')}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  isPopular
                    ? 'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-600/30'
                    : isEnterprise
                    ? 'bg-slate-100 hover:bg-white text-slate-900 font-extrabold'
                    : 'bg-surface-800 hover:bg-surface-700 text-slate-200 border border-slate-700'
                }`}
              >
                {plan.monthlyPrice === 0 ? 'Start Free' : plan.trialDays! > 0 ? 'Start Free Trial' : 'Subscribe Now'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Feature Matrix Table */}
      <div className="max-w-7xl mx-auto bg-surface-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 mb-20 overflow-x-auto">
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Layers className="w-5 h-5 text-brand-400" />
          Comprehensive Feature Entitlement Matrix
        </h2>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="py-3 px-4 font-bold">Platform Capability</th>
              <th className="py-3 px-4 font-bold text-center">Free</th>
              <th className="py-3 px-4 font-bold text-center">Starter</th>
              <th className="py-3 px-4 font-bold text-center text-brand-400">Professional</th>
              <th className="py-3 px-4 font-bold text-center">Business</th>
              <th className="py-3 px-4 font-bold text-center">Enterprise</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {Object.entries(BILLING_FEATURES).map(([key, feature]) => (
              <tr key={key} className="hover:bg-surface-800/30">
                <td className="py-3 px-4">
                  <div className="font-semibold text-slate-200">{feature.name}</div>
                  <div className="text-[11px] text-slate-500">{feature.description}</div>
                </td>
                {plans.map((p) => {
                  const hasFeature = p.features?.includes(key as any);
                  return (
                    <td key={p.code} className="py-3 px-4 text-center">
                      {hasFeature ? (
                        <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                      ) : (
                        <span className="text-slate-600">&mdash;</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* FAQ Section */}
      <div className="max-w-4xl mx-auto mb-16">
        <h2 className="text-2xl font-bold text-white text-center mb-8 flex items-center justify-center gap-2">
          <HelpCircle className="w-6 h-6 text-brand-400" />
          Frequently Asked Questions
        </h2>

        <div className="space-y-4">
          <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
            <h4 className="font-semibold text-sm text-slate-200 mb-1">
              What payment methods do you accept?
            </h4>
            <p className="text-xs text-slate-400">
              We process payments globally via Stripe for international credit/debit cards (USD, EUR, GBP) and Paystack for Nigerian and African bank transfers, cards, USSD, and mobile money.
            </p>
          </div>

          <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
            <h4 className="font-semibold text-sm text-slate-200 mb-1">
              How does the 14-day free trial work?
            </h4>
            <p className="text-xs text-slate-400">
              All Starter, Professional, and Business tiers come with a 14-day zero-risk trial. You can test autonomous agents, multichannel outreach, and CRM workflows immediately. You will not be charged until the trial concludes.
            </p>
          </div>

          <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
            <h4 className="font-semibold text-sm text-slate-200 mb-1">
              What happens if my team exceeds monthly resource limits?
            </h4>
            <p className="text-xs text-slate-400">
              We never cut off your live sales communications without warning. Consumption beyond included limits is metered on our ledger at transparent wholesale overage rates (e.g. $0.05 per search, $0.10 per lead) and automatically rolled into your next monthly invoice.
            </p>
          </div>

          <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
            <h4 className="font-semibold text-sm text-slate-200 mb-1">
              Can I cancel or switch plans at any time?
            </h4>
            <p className="text-xs text-slate-400">
              Yes. Upgrading applies unused cycle credits instantaneously through automated proration. Cancellations take effect at the end of your prepaid billing period, with zero cancellation penalties.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
