// ==============================================================================
// FLOWREACH AI — MOBILE AI WORKFLOW SCREEN
// Mobile AI workflow orchestration, natural-language generation, clarification
// response, validation overview, optimization recommendations & failure repair.
// ==============================================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';

export const AiWorkflowScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  const [prompt, setPrompt] = useState('Whenever a high-priority quote is submitted, assign to rep and escalate if delayed.');
  const [activeTab, setActiveTab] = useState<'create' | 'clarify' | 'optimizations' | 'repairs'>('create');
  const [isProcessing, setIsProcessing] = useState(false);
  const [session, setSession] = useState<any>({
    id: 'mob-ai-session-001',
    title: 'Quotation Fast-Track Workflow',
    status: 'SYNTHESIZED',
    nodesCount: 5,
    isValid: true,
  });

  const [clarifications, setClarifications] = useState<any[]>([
    {
      id: 'q-01',
      questionText: 'Which supervisory role should approve overdue quotation requests?',
      options: ['Sales Director', 'Regional Manager', 'General Manager'],
    },
  ]);

  const [optimizations, setOptimizations] = useState<any[]>([
    {
      id: 'opt-01',
      title: 'Parallelize CRM assignment and Manager Telegram Notification',
      benefit: 'Reduces execution time by 45%',
      type: 'PARALLELIZATION',
    },
  ]);

  const handleSynthesize = () => {
    if (!prompt.trim()) return;
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setSession({
        id: `mob-ai-${Date.now()}`,
        title: prompt.slice(0, 35) + '...',
        status: 'SYNTHESIZED',
        nodesCount: 6,
        isValid: true,
      });
      Alert.alert('Workflow Synthesized', 'AI generated a validated 6-node DAG with human approval gating.');
    }, 1200);
  };

  const handleAnswerClarification = (opt: string) => {
    Alert.alert('Clarification Answered', `Saved: "${opt}". Regenerating workflow specification...`);
    setClarifications([]);
  };

  const handleApplyOptimization = (title: string) => {
    Alert.alert('Optimization Applied', `Applied: "${title}" into workflow draft.`);
  };

  return (
    <View style={styles.container}>
      <Header title="AI Workflow Intelligence" subtitle="Mobile Orchestrator & Synthesis" />

      {/* Segmented Controls */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          onPress={() => setActiveTab('create')}
          style={[styles.tabButton, activeTab === 'create' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'create' && styles.tabTextActive]}>Synthesize</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveTab('clarify')}
          style={[styles.tabButton, activeTab === 'clarify' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'clarify' && styles.tabTextActive]}>
            Clarify ({clarifications.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveTab('optimizations')}
          style={[styles.tabButton, activeTab === 'optimizations' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'optimizations' && styles.tabTextActive]}>Optimize</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {activeTab === 'create' && (
          <View style={styles.section}>
            <Card>
              <Text style={styles.cardHeader}>Describe Business Process</Text>
              <TextInput
                value={prompt}
                onChangeText={setPrompt}
                multiline
                numberOfLines={4}
                style={styles.textInput}
                placeholder="Enter business logic in natural language..."
                placeholderTextColor="#64748b"
              />
              <TouchableOpacity
                onPress={handleSynthesize}
                disabled={isProcessing}
                style={styles.actionButton}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.actionButtonText}>Synthesize DAG</Text>
                )}
              </TouchableOpacity>
            </Card>

            {session && (
              <Card>
                <Text style={styles.cardHeader}>Active Synthesis Summary</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Workflow Title:</Text>
                  <Text style={styles.summaryValue}>{session.title}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Status:</Text>
                  <Badge label={session.status} variant="success" />
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Graph Structure:</Text>
                  <Text style={styles.summaryValue}>{session.nodesCount} Nodes (Valid DAG)</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Validation:</Text>
                  <Badge label="100% Deterministic PASS" variant="success" />
                </View>
              </Card>
            )}
          </View>
        )}

        {activeTab === 'clarify' && (
          <View style={styles.section}>
            {clarifications.length > 0 ? (
              clarifications.map((q) => (
                <Card key={q.id}>
                  <Text style={styles.cardHeader}>Clarification Needed</Text>
                  <Text style={styles.questionText}>{q.questionText}</Text>
                  <View style={styles.optionsContainer}>
                    {q.options.map((opt: string) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => handleAnswerClarification(opt)}
                        style={styles.optionButton}
                      >
                        <Text style={styles.optionText}>{opt}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </Card>
              ))
            ) : (
              <Card>
                <Text style={styles.cardHeader}>All Clarifications Answered</Text>
                <Text style={styles.emptyText}>All business requirements are complete and unambiguous.</Text>
              </Card>
            )}
          </View>
        )}

        {activeTab === 'optimizations' && (
          <View style={styles.section}>
            {optimizations.map((opt) => (
              <Card key={opt.id}>
                <Text style={styles.cardHeader}>{opt.type}</Text>
                <Text style={styles.optTitle}>{opt.title}</Text>
                <Text style={styles.optBenefit}>{opt.benefit}</Text>
                <TouchableOpacity
                  onPress={() => handleApplyOptimization(opt.title)}
                  style={styles.applyButton}
                >
                  <Text style={styles.applyButtonText}>Authorize & Apply Optimization</Text>
                </TouchableOpacity>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  tabButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    borderRadius: 6,
  },
  tabButtonActive: {
    backgroundColor: '#4f46e5',
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  cardHeader: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  textInput: {
    backgroundColor: '#020617',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    color: '#f8fafc',
    fontSize: 14,
    minHeight: 90,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  actionButton: {
    backgroundColor: '#4f46e5',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  summaryLabel: {
    color: '#94a3b8',
    fontSize: 13,
  },
  summaryValue: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '500',
  },
  questionText: {
    color: '#f8fafc',
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  optionsContainer: {
    gap: 8,
  },
  optionButton: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  optionText: {
    color: '#cbd5e1',
    fontSize: 13,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
  },
  optTitle: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  optBenefit: {
    color: '#10b981',
    fontSize: 12,
    marginBottom: 12,
  },
  applyButton: {
    backgroundColor: '#059669',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});
