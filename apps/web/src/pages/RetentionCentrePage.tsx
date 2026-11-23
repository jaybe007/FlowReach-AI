import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  TrendingUp,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

interface RetentionAssessment {
  id: string;
  customerId: string;
  churnRiskScore: number;
  riskClassification: string;
  confidence: number;
  riskFactors: any;
  recommendedInterventions: any;
  status: string;
  assessedAt: string;
  customer: { id: string; companyName: string; customerNumber: string; healthScore: number };
}

interface ExpansionOpportunity {
  id: string;
  customerId: string;
  expansionType: string;
  productName: string;
  estimatedValue: number;
  currency: string;
  rationale: string;
  confidence: number;
  status: string;
  convertedOpportunityId?: string;
  customer: { id: string; companyName: string; customerNumber: string };
}

export const RetentionCentrePage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [assessments, setAssessments] = useState<RetentionAssessment[]>([]);
  const [expansions, setExpansions] = useState<ExpansionOpportunity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resAssess, resExp] = await Promise.all([
        apiClient.get<any>('/customer-success/retention/assessments'),
        apiClient.get<any[]>('/customer-success/expansion/opportunities'),
      ]);
      setAssessments(resAssess.items || []);
      setExpansions(resExp || []);
    } catch (err) {
      console.error('Failed to load retention data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleConvertExpansion = async (expansionId: string) => {
    try {
      setActionMessage('Converting expansion to sales opportunity...');
      const res = await apiClient.post<any>(`/customer-success/expansion/opportunities/${expansionId}/convert`);
      setActionMessage(`Created Sales Opportunity: "${res.opportunityName}" ($${res.estimatedValue.toLocaleString()})`);
      fetchData();
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  const getRiskBadge = (level: string, score: number) => {
    if (level === 'critical' || score >= 75) return <Badge variant="danger">Critical Risk ({score}%)</Badge>;
    if (level === 'high' || score >= 50) return <Badge variant="warning">High Risk ({score}%)</Badge>;
    if (level === 'moderate' || score >= 25) return <Badge variant="info">Moderate ({score}%)</Badge>;
    return <Badge variant="success">Low Risk ({score}%)</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Retention & Expansion Intelligence</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Predictive churn risk mitigation, account health turnarounds, and cross-sell expansion pipelines.
          </p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center space-x-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh</span>
        </button>
      </div>

      {actionMessage && (
        <div className="rounded-lg bg-indigo-50 p-4 text-sm font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
          {actionMessage}
        </div>
      )}

      {/* Grid: At-Risk Retention Queue & Expansion Opportunities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Retention & Churn Assessments */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center space-x-2">
              <ShieldAlert className="h-5 w-5 text-rose-600" />
              <span>Churn Risk Assessments</span>
            </h2>
            <span className="text-xs text-gray-400">{assessments.length} accounts analyzed</span>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="py-8 text-center text-sm text-gray-500">Loading risk assessments...</div>
            ) : assessments.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500">
                No active high-risk accounts detected. All customer health scores are within target thresholds.
              </div>
            ) : (
              assessments.map((ass) => (
                <div
                  key={ass.id}
                  className="rounded-lg border border-gray-100 p-4 dark:border-gray-800 text-xs space-y-2 hover:border-gray-300 transition"
                >
                  <div className="flex items-center justify-between font-medium">
                    <span className="text-sm font-bold text-gray-900 dark:text-white">
                      {ass.customer.companyName}
                    </span>
                    {getRiskBadge(ass.riskClassification, ass.churnRiskScore)}
                  </div>
                  <div className="text-gray-500">
                    Health Score: {ass.customer.healthScore}/100 • Status: <span className="capitalize">{ass.status.replace('_', ' ')}</span>
                  </div>

                  {/* Primary Risk Drivers */}
                  {Array.isArray(ass.riskFactors) && ass.riskFactors.length > 0 && (
                    <div className="bg-rose-50/50 dark:bg-rose-950/20 p-2.5 rounded text-rose-700 dark:text-rose-300">
                      <span className="font-semibold">Risk Drivers:</span>
                      <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                        {ass.riskFactors.map((rf: string, idx: number) => (
                          <li key={idx}>{rf}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommended Interventions */}
                  {Array.isArray(ass.recommendedInterventions) && ass.recommendedInterventions.length > 0 && (
                    <div className="bg-indigo-50/50 dark:bg-indigo-950/20 p-2.5 rounded text-indigo-700 dark:text-indigo-300">
                      <span className="font-semibold">Recommended Intervention Playbook:</span>
                      <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                        {ass.recommendedInterventions.map((ri: string, idx: number) => (
                          <li key={idx}>{ri}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Expansion & Cross-Sell Opportunities */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
              <span>Expansion & Upsell Intelligence</span>
            </h2>
            <span className="text-xs text-gray-400">{expansions.length} opportunities</span>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="py-8 text-center text-sm text-gray-500">Loading expansion recommendations...</div>
            ) : expansions.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500">
                No expansion recommendations generated yet.
              </div>
            ) : (
              expansions.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-lg border border-gray-100 p-4 dark:border-gray-800 text-xs space-y-2 hover:border-gray-300 transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-gray-900 dark:text-white">{exp.productName}</span>
                      <div className="text-gray-400">{exp.customer.companyName} • Type: <span className="capitalize">{exp.expansionType.replace('_', ' ')}</span></div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                        +${Number(exp.estimatedValue).toLocaleString()}
                      </div>
                      <span className="text-[10px] text-gray-400">Confidence: {exp.confidence}%</span>
                    </div>
                  </div>

                  <p className="text-gray-600 dark:text-gray-300 italic bg-gray-50 dark:bg-gray-800/40 p-2 rounded">
                    "{exp.rationale}"
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400 capitalize">
                      {exp.status.replace('_', ' ')}
                    </span>
                    {exp.convertedOpportunityId ? (
                      <span className="text-emerald-600 font-medium">Converted to Deal Opportunity ✓</span>
                    ) : (
                      <button
                        onClick={() => handleConvertExpansion(exp.id)}
                        className="flex items-center space-x-1 rounded bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 shadow-sm"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Convert to Sales Opportunity</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
