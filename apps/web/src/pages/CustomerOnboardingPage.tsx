import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  Clock,
  User,
  ArrowRight,
  Shield,
  Layers,
  Calendar,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

export const CustomerOnboardingPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const [onboardings, setOnboardings] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchOnboardings();
  }, []);

  const fetchOnboardings = async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/sales/onboarding');
      setOnboardings(res.data || res || []);
    } catch (err) {
      console.error('Failed to load onboardings', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteOnboarding = async (id: string) => {
    try {
      await apiClient.post(`/sales/onboarding/${id}/complete`, {});
      fetchOnboardings();
    } catch (err: any) {
      alert(`Completion failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Customer Onboarding & Handover</h1>
            <Badge variant="brand">Post-Sale Handover</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Automated handover records triggered upon deal WON. Manages milestones, deliverables, and customer kickoff.
          </p>
        </div>
      </div>

      <div className="bg-surface-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">Loading onboarding records...</div>
        ) : onboardings.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            No customer onboarding records yet. Closing an opportunity as WON in the Visual Pipeline triggers an onboarding record automatically.
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {onboardings.map((rec) => (
              <div key={rec.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-850 transition">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-base">{rec.lead?.businessName}</span>
                    <Badge variant={rec.status === 'handover_completed' ? 'success' : 'brand'}>
                      {rec.status.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-400">
                    Deal: <strong className="text-slate-300">{rec.opportunity?.name}</strong> • Value: <strong className="text-emerald-400">${Number(rec.dealValue).toLocaleString()} {rec.currency}</strong>
                  </div>
                  <div className="text-xs text-slate-400">
                    Account Manager: {rec.assignedAccountManager ? `${rec.assignedAccountManager.firstName} ${rec.assignedAccountManager.lastName}` : 'Unassigned'}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {rec.status !== 'handover_completed' && (
                    <button
                      onClick={() => handleCompleteOnboarding(rec.id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold"
                    >
                      Complete Handover
                    </button>
                  )}
                  <button
                    onClick={() => onNavigate(`/sales/opportunities/${rec.opportunityId}`)}
                    className="px-3 py-1.5 bg-surface-800 hover:bg-surface-750 text-slate-300 rounded-lg text-xs font-medium border border-slate-700"
                  >
                    View Opportunity
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
