import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';

interface StageSummary {
  id: string;
  name: string;
  count: number;
  totalValue: number;
}

interface DealCardItem {
  id: string;
  name: string;
  company: string;
  value: number;
  probability: number;
  stageId: string;
}

export const SalesPipelineScreen: React.FC = () => {
  const [activeStage, setActiveStage] = useState('st-1');

  const stages: StageSummary[] = [
    { id: 'st-1', name: 'Qualified', count: 8, totalValue: 420000 },
    { id: 'st-2', name: 'Proposal', count: 5, totalValue: 680000 },
    { id: 'st-3', name: 'Negotiation', count: 4, totalValue: 550000 },
    { id: 'st-4', name: 'Closed Won', count: 12, totalValue: 1250000 },
  ];

  const [deals, setDeals] = useState<DealCardItem[]>([
    {
      id: 'dl-1',
      name: 'Omnichannel Enterprise License',
      company: 'Apex Logistics Global',
      value: 120000,
      probability: 70,
      stageId: 'st-1',
    },
    {
      id: 'dl-2',
      name: 'Custom AI Agent Fleet',
      company: 'Zenith Health Diagnostics',
      value: 95000,
      probability: 60,
      stageId: 'st-1',
    },
    {
      id: 'dl-3',
      name: 'Global WhatsApp Discovery',
      company: 'FinServe West Africa',
      value: 65000,
      probability: 50,
      stageId: 'st-1',
    },
    {
      id: 'dl-4',
      name: '3-Year Platform Expansion',
      company: 'BlueSky Fintech Ltd',
      value: 380000,
      probability: 85,
      stageId: 'st-2',
    },
  ]);

  const advanceStage = (dealId: string) => {
    setDeals((prev) =>
      prev.map((d) => {
        if (d.id === dealId) {
          const nextStageId = d.stageId === 'st-1' ? 'st-2' : d.stageId === 'st-2' ? 'st-3' : 'st-4';
          Alert.alert('Stage Advanced', `${d.company} moved to next pipeline stage.`);
          return { ...d, stageId: nextStageId, probability: Math.min(100, d.probability + 20) };
        }
        return d;
      }),
    );
  };

  const filteredDeals = deals.filter((d) => d.stageId === activeStage);

  return (
    <View style={styles.container}>
      <Header
        title="Sales Pipeline"
        subtitle="Opportunities & Revenue Operations"
      />

      {/* Horizontal Stage Scroll Selector */}
      <View style={styles.stageScrollContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stageScroll}>
          {stages.map((stage) => (
            <TouchableOpacity
              key={stage.id}
              style={[
                styles.stagePill,
                activeStage === stage.id && styles.stagePillActive,
              ]}
              onPress={() => setActiveStage(stage.id)}
            >
              <Text
                style={[
                  styles.stageName,
                  activeStage === stage.id && styles.stageNameActive,
                ]}
              >
                {stage.name} ({stage.count})
              </Text>
              <Text style={styles.stageVal}>${(stage.totalValue / 1000).toFixed(0)}k</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Deals List */}
      <ScrollView style={styles.content}>
        {filteredDeals.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No deals in this stage.</Text>
          </Card>
        ) : (
          filteredDeals.map((deal) => (
            <Card key={deal.id} style={styles.card}>
              <View style={styles.dealHeader}>
                <View>
                  <Text style={styles.companyName}>{deal.company}</Text>
                  <Text style={styles.dealName}>{deal.name}</Text>
                </View>
                <Text style={styles.dealValue}>${deal.value.toLocaleString()}</Text>
              </View>

              <View style={styles.probRow}>
                <Text style={styles.probText}>Win Probability: {deal.probability}%</Text>
                <Badge
                  label={deal.probability >= 70 ? 'High Confidence' : 'Moderate'}
                  variant={deal.probability >= 70 ? 'success' : 'primary'}
                />
              </View>

              <View style={styles.barBackground}>
                <View style={[styles.barFill, { width: `${deal.probability}%` }]} />
              </View>

              <TouchableOpacity
                style={styles.advanceBtn}
                onPress={() => advanceStage(deal.id)}
              >
                <Text style={styles.advanceBtnText}>Advance Stage →</Text>
              </TouchableOpacity>
            </Card>
          ))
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
  stageScrollContainer: {
    backgroundColor: '#030712',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 10,
  },
  stageScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  stagePill: {
    backgroundColor: '#111827',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    minWidth: 110,
  },
  stagePillActive: {
    backgroundColor: '#312e81',
    borderColor: '#6366f1',
  },
  stageName: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  stageNameActive: {
    color: '#ffffff',
  },
  stageVal: {
    color: '#4ade80',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  content: {
    padding: 16,
  },
  card: {
    marginBottom: 12,
  },
  dealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  companyName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  dealName: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  dealValue: {
    color: '#4ade80',
    fontSize: 16,
    fontWeight: '800',
  },
  probRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  probText: {
    color: '#64748b',
    fontSize: 12,
  },
  barBackground: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    marginVertical: 8,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#4f46e5',
    borderRadius: 2,
  },
  advanceBtn: {
    backgroundColor: '#1f2937',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  advanceBtnText: {
    color: '#818cf8',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    color: '#64748b',
    textAlign: 'center',
    padding: 16,
    fontSize: 13,
  },
});
