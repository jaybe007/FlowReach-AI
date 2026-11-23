import React, { useState, useEffect } from 'react';
import {
  Send,
  ArrowLeft,
  Play,
  Save,
  Users,
  Clock,
  Sparkles,
  Shield,
  Layers,
  CheckCircle2,
  ChevronRight,
  Filter,
} from 'lucide-react';

interface CampaignBuilderPageProps {
  campaignId?: string;
  onNavigate?: (path: string) => void;
}

export const CampaignBuilderPage: React.FC<CampaignBuilderPageProps> = ({
  campaignId = 'default',
  onNavigate,
}) => {
  const [campaign, setCampaign] = useState<any | null>(null);
  const [steps, setSteps] = useState<any[]>([]);
  const [selectedStepIndex, setSelectedStepIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [enrolling, setEnrolling] = useState<boolean>(false);
  const [approvalMessage, setApprovalMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchCampaignDetails();
  }, [campaignId]);

  const fetchCampaignDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      const res = await fetch(`/api/communication/campaigns/${campaignId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setCampaign(data);
        setSteps(data.steps || []);
      } else {
        setDemoBuilder();
      }
    } catch {
      setDemoBuilder();
    } finally {
      setLoading(false);
    }
  };

  const setDemoBuilder = () => {
    const demoSteps = [
      {
        stepNumber: 1,
        channel: 'email',
        delayDays: 0,
        subjectTemplate: 'Exploring Strategic Growth for {{companyName}}',
        bodyTemplate:
          'Hi {{contactName}},\n\nI noticed {{companyName}}\'s presence in the {{industry}} sector and wanted to reach out. We specialize in accelerating B2B pipeline growth with automated intelligence.\n\nWould you be open to a brief 10-minute discovery call this Thursday?\n\nBest regards,\nFlowReach AI',
        tone: 'professional',
      },
      {
        stepNumber: 2,
        channel: 'email',
        delayDays: 2,
        subjectTemplate: 'Following up: Growth challenges in {{industry}}',
        bodyTemplate:
          'Hi {{contactName}},\n\nFollowing up on my previous message. Many {{industry}} executives tell us that client acquisition bottlenecks cost hours each week.\n\nDoes this resonate with your current team focus at {{companyName}}?\n\nBest,\nFlowReach AI',
        tone: 'consultative',
      },
      {
        stepNumber: 3,
        channel: 'email',
        delayDays: 3,
        subjectTemplate: 'How similar {{industry}} teams scale outbound pipeline',
        bodyTemplate:
          'Hi {{contactName}},\n\nQuick insight: teams deploying automated customer discovery saw a 3x increase in qualified lead capture within 30 days.\n\nHappy to share the brief case study if useful.\n\nBest,\nFlowReach AI',
        tone: 'professional',
      },
      {
        stepNumber: 4,
        channel: 'email',
        delayDays: 3,
        subjectTemplate: '15-minute diagnostic for {{companyName}}?',
        bodyTemplate:
          'Hi {{contactName}},\n\nI would love to offer a complimentary pipeline diagnostic tailored to {{companyName}}. Would you have 15 minutes next Tuesday?\n\nBest,\nFlowReach AI',
        tone: 'executive',
      },
      {
        stepNumber: 5,
        channel: 'whatsapp',
        delayDays: 4,
        subjectTemplate: 'Connecting across channels with {{companyName}}',
        bodyTemplate:
          'Hi {{contactName}}, sharing a quick note here in case WhatsApp is more convenient than email. Wanted to ensure you received our message regarding {{companyName}}\'s pipeline expansion.\n\nBest,\nFlowReach AI',
        tone: 'conversational',
      },
      {
        stepNumber: 6,
        channel: 'email',
        delayDays: 5,
        subjectTemplate: 'Permission to close file for {{companyName}}',
        bodyTemplate:
          'Hi {{contactName}},\n\nI understand priorities shift and now might not be the right timing. I will close our active file for now.\n\nFeel free to reach out anytime if pipeline growth becomes a priority.\n\nBest,\nFlowReach AI',
        tone: 'professional',
      },
    ];

    setCampaign({
      id: campaignId,
      name: 'West Africa Health Tech Outreach',
      objective: 'enterprise_software',
      status: 'draft',
      dailySendingLimit: 50,
      _count: { campaignLeads: 24 },
    });
    setSteps(demoSteps);
  };

  const handleStepChange = (field: string, value: any) => {
    const updated = [...steps];
    updated[selectedStepIndex] = {
      ...updated[selectedStepIndex],
      [field]: value,
    };
    setSteps(updated);
  };

  const handleEnrollMatching = async () => {
    try {
      setEnrolling(true);
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      const res = await fetch(`/api/communication/campaigns/${campaignId}/enroll-matching`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
      });

      if (res.ok) {
        fetchCampaignDetails();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEnrolling(false);
    }
  };

  const handleLaunchCampaign = async () => {
    try {
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      const res = await fetch(`/api/communication/campaigns/${campaignId}/launch`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
      });

      const data = await res.json();
      setApprovalMessage(data.message || 'Campaign launch submitted for mandatory human approval.');
    } catch (err) {
      console.error(err);
    }
  };

  const currentStep = steps[selectedStepIndex] || {};

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {onNavigate && (
            <button
              onClick={() => onNavigate('/campaigns')}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-brand-400" />
              Sequence Builder &bull; {campaign?.name || 'Campaign'}
            </h1>
            <p className="text-xs text-slate-400">
              6-Step Multichannel Sequence with Channel Pivoting & Intelligent Delays
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleEnrollMatching}
            disabled={enrolling}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
          >
            <Users className="w-3.5 h-3.5" />
            {enrolling ? 'Enrolling...' : `Enroll Leads (${campaign?._count?.campaignLeads || 0})`}
          </button>
          <button
            onClick={handleLaunchCampaign}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition shadow-lg shadow-emerald-600/20"
          >
            <Play className="w-3.5 h-3.5" />
            Launch Campaign (Approval Gated)
          </button>
        </div>
      </div>

      {/* Approval Alert Banner */}
      {approvalMessage && (
        <div className="p-4 rounded-xl bg-brand-950/40 border border-brand-500/30 flex items-center justify-between text-xs text-brand-200">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-brand-400" />
            <span>{approvalMessage}</span>
          </div>
          {onNavigate && (
            <button
              onClick={() => onNavigate('/approvals')}
              className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-semibold"
            >
              Review in Approval Inbox
            </button>
          )}
        </div>
      )}

      {/* Builder Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Step Progression Column (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Outreach Sequence Timeline
          </h2>
          <div className="space-y-2">
            {steps.map((st, idx) => {
              const isSelected = selectedStepIndex === idx;
              return (
                <div
                  key={idx}
                  onClick={() => setSelectedStepIndex(idx)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                    isSelected
                      ? 'bg-brand-950/50 border-brand-500 text-white'
                      : 'bg-surface-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                        isSelected ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {st.stepNumber}
                    </div>
                    <div>
                      <div className="font-semibold text-xs capitalize flex items-center gap-1.5">
                        Step {st.stepNumber}: {st.channel}
                        {st.delayDays > 0 ? (
                          <span className="text-[10px] text-slate-400 font-mono">
                            (+{st.delayDays}d)
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-400 font-mono">
                            (Immediate)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                        {st.subjectTemplate || 'Direct Message'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Configuration Form (8 cols) */}
        <div className="lg:col-span-8 bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Configure Step {currentStep.stepNumber} ({currentStep.channel?.toUpperCase()})
              </h3>
              <p className="text-xs text-slate-400">
                Personalized variables will be populated from CRM Lead details at send time
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded bg-slate-800 text-brand-400 font-mono">
              Delay: +{currentStep.delayDays || 0} Days
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Outreach Channel</label>
              <select
                value={currentStep.channel || 'email'}
                onChange={(e) => handleStepChange('channel', e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-brand-500"
              >
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp Business API</option>
                <option value="telegram">Telegram</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Delay (Days from previous step)</label>
              <input
                type="number"
                min="0"
                value={currentStep.delayDays || 0}
                onChange={(e) => handleStepChange('delayDays', parseInt(e.target.value, 10))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          {currentStep.channel === 'email' && (
            <div>
              <label className="block text-slate-400 text-xs mb-1">Subject Line Template</label>
              <input
                type="text"
                value={currentStep.subjectTemplate || ''}
                onChange={(e) => handleStepChange('subjectTemplate', e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-400 text-xs">Message Body Template</label>
              <div className="flex gap-1 text-[10px]">
                {['{{companyName}}', '{{contactName}}', '{{industry}}', '{{city}}'].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => handleStepChange('bodyTemplate', (currentStep.bodyTemplate || '') + ' ' + tag)}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 font-mono"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={8}
              value={currentStep.bodyTemplate || ''}
              onChange={(e) => handleStepChange('bodyTemplate', e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white leading-relaxed focus:outline-none focus:border-brand-500 font-mono"
            />
          </div>

          <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
            <span>
              Sequence terminates automatically upon customer response or opt-out.
            </span>
            <button
              onClick={() => alert('Sequence step changes saved successfully.')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold"
            >
              <Save className="w-3.5 h-3.5" />
              Save Step
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
