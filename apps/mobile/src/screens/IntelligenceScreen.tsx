import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';

interface RecommendationItem {
  id: string;
  title: string;
  category: string;
  riskLevel: 'low' | 'medium' | 'high';
  impact: string;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
}

export const IntelligenceScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'insights' | 'forecast' | 'assistant'>('insights');
  const [chatInput, setChatInput] = useState('');
  const [chatResponse, setChatResponse] = useState<string | null>(null);

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([
    {
      id: 'rec-1',
      title: 'Accelerate Enterprise Outreach: TechCorp Account',
      category: 'Sales Outreach',
      riskLevel: 'low',
      impact: '+$45,000 Expected Value',
      status: 'pending',
      reason: 'Lead conversion affinity crossed 82% after CXO whitepaper downloads.',
    },
    {
      id: 'rec-2',
      title: 'Proactive Churn Intervention: Apex Logistics',
      category: 'Churn Prevention',
      riskLevel: 'medium',
      impact: 'Preserve $32,400 ARR',
      status: 'pending',
      reason: 'Seat utilization down 40% in past 14 days; renewal in 28 days.',
    },
    {
      id: 'rec-3',
      title: 'Reallocate Outreach to EMEA Financial Sector',
      category: 'Campaign Optimization',
      riskLevel: 'low',
      impact: '+18% Deal Velocity',
      status: 'approved',
      reason: 'Banking pipeline velocity is 2.3x higher than industrial sector.',
    },
  ]);

  const handleApprove = (id: string) => {
    setRecommendations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'approved' } : r)),
    );
    Alert.alert('Decision Approved', 'Action dispatched to autonomous workflow engine with full audit log.');
  };

  const handleReject = (id: string) => {
    setRecommendations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r)),
    );
    Alert.alert('Recommendation Declined', 'Feedback captured for model reinforcement.');
  };

  const handleAskAssistant = () => {
    if (!chatInput.trim()) return;
    const query = chatInput.trim();
    setChatInput('');

    if (query.toLowerCase().includes('forecast') || query.toLowerCase().includes('revenue')) {
      setChatResponse(
        'Expected 90-day pipeline revenue is $312,000 USD (95% CI: $230,000 to $415,000). Direct inbound and multichannel outreach represent 78% of projected yield.',
      );
    } else if (query.toLowerCase().includes('churn') || query.toLowerCase().includes('retention')) {
      setChatResponse(
        'Apex Logistics Inc. has an 84% churn risk score due to a 40% reduction in daily logins and imminent renewal. Urgent CSM engagement recommended.',
      );
    } else {
      setChatResponse(
        'Autonomous operations are optimal across all modules. 3 active agents are operating at Level 2 and Level 3 with zero circuit breakers tripped.',
      );
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="AI Intelligence Hub"
        subtitle="Predictive Analytics & Autonomous Decisions"
      />

      {/* Tabs */}
      <View style={styles.tabBar}>
        {[
          { key: 'insights', label: 'Decisions' },
          { key: 'forecast', label: 'Sales Forecast' },
          { key: 'assistant', label: 'AI Advisor' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabButton, activeTab === tab.key && styles.tabButtonActive]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text
              style={[styles.tabButtonText, activeTab === tab.key && styles.tabButtonTextActive]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
        {/* TAB 1: DECISIONS & RECOMMENDATIONS */}
        {activeTab === 'insights' && (
          <View style={styles.section}>
            {/* Anomaly Banner */}
            <Card style={styles.anomalyCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.anomalyTitle}>⚠️ Operational Anomaly Detected</Text>
                <Badge variant="warning" label="Active" />
              </View>
              <Text style={styles.anomalyText}>
                Mid-market pipeline stage velocity slowed by +94% compared to baseline.
              </Text>
            </Card>

            <Text style={styles.sectionHeader}>Priority AI Recommendations</Text>
            {recommendations.map((rec) => (
              <Card key={rec.id} style={styles.recCard}>
                <View style={styles.rowBetween}>
                  <Badge variant="primary" label={rec.category} />
                  <Badge
                    variant={rec.riskLevel === 'low' ? 'success' : 'warning'}
                    label={`${rec.riskLevel.toUpperCase()} RISK`}
                  />
                </View>

                <Text style={styles.recTitle}>{rec.title}</Text>
                <Text style={styles.recReason}>{rec.reason}</Text>

                <View style={styles.impactContainer}>
                  <Text style={styles.impactLabel}>Projected Impact:</Text>
                  <Text style={styles.impactValue}>{rec.impact}</Text>
                </View>

                {rec.status === 'pending' ? (
                  <View style={styles.buttonRow}>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.approveBtn]}
                      onPress={() => handleApprove(rec.id)}
                    >
                      <Text style={styles.btnTextWhite}>Approve Action</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.declineBtn]}
                      onPress={() => handleReject(rec.id)}
                    >
                      <Text style={styles.btnTextMuted}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.statusRow}>
                    <Text
                      style={[
                        styles.statusText,
                        rec.status === 'approved' ? styles.statusApproved : styles.statusDeclined,
                      ]}
                    >
                      {rec.status === 'approved' ? '✓ Approved & Executed' : '✕ Declined'}
                    </Text>
                  </View>
                )}
              </Card>
            ))}
          </View>
        )}

        {/* TAB 2: SALES FORECAST */}
        {activeTab === 'forecast' && (
          <View style={styles.section}>
            <Card style={styles.forecastCard}>
              <Text style={styles.forecastHeader}>90-Day Probabilistic Sales Forecast</Text>
              <Text style={styles.forecastSub}>Monte Carlo simulation (1,000 iterations)</Text>

              <View style={styles.forecastGrid}>
                <View style={styles.forecastCol}>
                  <Text style={styles.scenarioLabel}>Conservative</Text>
                  <Text style={styles.scenarioValue}>$245,000</Text>
                  <Text style={styles.scenarioSub}>P10 Floor</Text>
                </View>
                <View style={[styles.forecastCol, styles.forecastColActive]}>
                  <Text style={[styles.scenarioLabel, styles.scenarioLabelActive]}>Expected</Text>
                  <Text style={[styles.scenarioValue, styles.scenarioValueActive]}>$312,000</Text>
                  <Text style={styles.scenarioSubActive}>P50 Mean</Text>
                </View>
                <View style={styles.forecastCol}>
                  <Text style={styles.scenarioLabel}>Optimistic</Text>
                  <Text style={styles.scenarioValue}>$398,000</Text>
                  <Text style={styles.scenarioSub}>P90 Ceiling</Text>
                </View>
              </View>

              <View style={styles.confidenceRow}>
                <Text style={styles.confidenceText}>Historical Accuracy Score: 94.2%</Text>
                <Badge variant="success" label="High Confidence" />
              </View>
            </Card>

            <Text style={styles.sectionHeader}>Predictive Churn Risk Ranking</Text>
            <Card style={styles.churnCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.churnOrg}>Apex Logistics Inc.</Text>
                <Badge variant="danger" label="84% CHURN RISK" />
              </View>
              <Text style={styles.churnFactor}>• 40% reduction in active daily logins</Text>
              <Text style={styles.churnFactor}>• Contract renewal expires in 28 days</Text>
              <Text style={styles.churnAction}>Recommended: CSM executive outreach & retention discount</Text>
            </Card>
          </View>
        )}

        {/* TAB 3: EXECUTIVE ASSISTANT */}
        {activeTab === 'assistant' && (
          <View style={styles.section}>
            <Card style={styles.chatCard}>
              <Text style={styles.chatHeader}>Governed Executive AI Assistant</Text>
              <Text style={styles.chatSub}>
                Natural language semantic queries with evidence citations
              </Text>

              {chatResponse && (
                <View style={styles.responseBubble}>
                  <Text style={styles.responseRole}>AI Intelligence Advisor</Text>
                  <Text style={styles.responseText}>{chatResponse}</Text>
                </View>
              )}

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ask about revenue, churn, or agent policies..."
                  placeholderTextColor="#64748b"
                  value={chatInput}
                  onChangeText={setChatInput}
                />
                <TouchableOpacity style={styles.sendButton} onPress={handleAskAssistant}>
                  <Text style={styles.sendButtonText}>Ask</Text>
                </TouchableOpacity>
              </View>
            </Card>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabButtonActive: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
  },
  tabButtonText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  tabButtonTextActive: {
    color: '#818cf8',
    fontWeight: '700',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  anomalyCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    padding: 12,
  },
  anomalyTitle: {
    color: '#fbbf24',
    fontSize: 13,
    fontWeight: '700',
  },
  anomalyText: {
    color: '#fde68a',
    fontSize: 11,
    marginTop: 4,
  },
  recCard: {
    padding: 14,
    gap: 8,
  },
  recTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  recReason: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 16,
  },
  impactContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    padding: 8,
    borderRadius: 6,
  },
  impactLabel: {
    color: '#94a3b8',
    fontSize: 11,
  },
  impactValue: {
    color: '#818cf8',
    fontSize: 11,
    fontWeight: '700',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  approveBtn: {
    backgroundColor: '#10b981',
  },
  declineBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  btnTextWhite: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  btnTextMuted: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  statusRow: {
    marginTop: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusApproved: {
    color: '#34d399',
  },
  statusDeclined: {
    color: '#f87171',
  },
  forecastCard: {
    padding: 14,
    gap: 12,
  },
  forecastHeader: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  forecastSub: {
    color: '#94a3b8',
    fontSize: 11,
  },
  forecastGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  forecastCol: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  forecastColActive: {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  scenarioLabel: {
    color: '#94a3b8',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  scenarioLabelActive: {
    color: '#a5b4fc',
    fontWeight: '700',
  },
  scenarioValue: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  scenarioValueActive: {
    color: '#818cf8',
  },
  scenarioSub: {
    color: '#64748b',
    fontSize: 9,
    marginTop: 2,
  },
  scenarioSubActive: {
    color: '#a5b4fc',
    fontSize: 9,
    marginTop: 2,
  },
  confidenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  confidenceText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  churnCard: {
    padding: 14,
    gap: 6,
  },
  churnOrg: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  churnFactor: {
    color: '#cbd5e1',
    fontSize: 11,
  },
  churnAction: {
    color: '#818cf8',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  chatCard: {
    padding: 14,
    gap: 12,
  },
  chatHeader: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  chatSub: {
    color: '#94a3b8',
    fontSize: 11,
  },
  responseBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 12,
    borderRadius: 8,
    gap: 4,
  },
  responseRole: {
    color: '#818cf8',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  responseText: {
    color: '#e2e8f0',
    fontSize: 12,
    lineHeight: 18,
  },
  inputContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#ffffff',
    fontSize: 12,
  },
  sendButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
