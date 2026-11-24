import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';

export const AnalyticsScreen: React.FC = () => {
  const [period, setPeriod] = useState('30d');

  return (
    <View style={styles.container}>
      <Header
        title="Executive BI Analytics"
        subtitle="Revenue Operations • Forecasts • Efficiency"
      />

      {/* Period Filter */}
      <View style={styles.filterRow}>
        {['7d', '30d', '90d', 'ytd'].map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.filterBtn, period === p && styles.filterBtnActive]}
            onPress={() => setPeriod(p)}
          >
            <Text
              style={[
                styles.filterText,
                period === p && styles.filterTextActive,
              ]}
            >
              {p.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content}>
        {/* Core Financial Metrics */}
        <View style={styles.grid}>
          <Card style={styles.metricCard}>
            <Text style={styles.label}>Monthly Recurring Rev</Text>
            <Text style={styles.val}>$214,500</Text>
            <Badge label="+14.2% YoY" variant="success" />
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.label}>Annual Run Rate</Text>
            <Text style={styles.val}>$2.57M</Text>
            <Badge label="Pacing Goal" variant="primary" />
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.label}>Gross Margin</Text>
            <Text style={styles.val}>86.4%</Text>
            <Badge label="SaaS Benchmark" variant="success" />
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.label}>Net Churn</Text>
            <Text style={[styles.val, { color: '#4ade80' }]}>0.8%</Text>
            <Badge label="Best in Class" variant="success" />
          </Card>
        </View>

        {/* AI Executive Decision Intelligence */}
        <Card style={styles.aiInsightCard}>
          <View style={styles.aiHeader}>
            <Text style={styles.aiTitle}>AI Executive Decision Intelligence</Text>
            <Badge label="Synthesized" variant="primary" />
          </View>
          <Text style={styles.aiBody}>
            Analysis of Phase 6–8 pipeline operations indicates a 22% higher win probability for
            leads engaged through Telegram within 15 minutes of discovery. Recommend expanding
            autonomous outbound capacity in West African logistics sector.
          </Text>
        </Card>

        {/* Funnel Conversion Efficiency */}
        <Card>
          <Text style={styles.cardHeading}>Pipeline Conversion Velocity</Text>
          <View style={styles.funnelRow}>
            <Text style={styles.funnelStage}>Discovery → Lead:</Text>
            <Text style={styles.funnelVal}>34.2%</Text>
          </View>
          <View style={styles.funnelRow}>
            <Text style={styles.funnelStage}>Lead → Proposal:</Text>
            <Text style={styles.funnelVal}>28.5%</Text>
          </View>
          <View style={styles.funnelRow}>
            <Text style={styles.funnelStage}>Proposal → Closed Won:</Text>
            <Text style={styles.funnelVal}>52.1%</Text>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  filterRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#111827',
  },
  filterBtnActive: {
    backgroundColor: '#4f46e5',
  },
  filterText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#ffffff',
  },
  content: {
    padding: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metricCard: {
    width: '48%',
    padding: 12,
    marginBottom: 8,
  },
  label: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  val: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
  },
  aiInsightCard: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
    marginBottom: 12,
  },
  aiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  aiTitle: {
    color: '#818cf8',
    fontSize: 14,
    fontWeight: '700',
  },
  aiBody: {
    color: '#e0e7ff',
    fontSize: 13,
    lineHeight: 18,
  },
  cardHeading: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  funnelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  funnelStage: {
    color: '#94a3b8',
    fontSize: 13,
  },
  funnelVal: {
    color: '#f1f5f9',
    fontSize: 13,
    fontWeight: '700',
  },
});
