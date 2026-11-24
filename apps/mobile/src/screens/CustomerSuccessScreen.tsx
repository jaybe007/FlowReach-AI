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

interface ClientHealthItem {
  id: string;
  name: string;
  arr: string;
  healthScore: number;
  churnRisk: 'low' | 'moderate' | 'high';
  renewalDays: number;
  lastTouchpoint: string;
}

export const CustomerSuccessScreen: React.FC = () => {
  const [clients] = useState<ClientHealthItem[]>([
    {
      id: 'cs-1',
      name: 'OmniGlobal Freight Systems',
      arr: '$140,000',
      healthScore: 94,
      churnRisk: 'low',
      renewalDays: 140,
      lastTouchpoint: '3 days ago',
    },
    {
      id: 'cs-2',
      name: 'PayStack Corporate Partners',
      arr: '$95,000',
      healthScore: 68,
      churnRisk: 'moderate',
      renewalDays: 42,
      lastTouchpoint: '12 days ago',
    },
    {
      id: 'cs-3',
      name: 'Sahara Retail Aggregators',
      arr: '$72,000',
      healthScore: 48,
      churnRisk: 'high',
      renewalDays: 18,
      lastTouchpoint: '19 days ago',
    },
  ]);

  const handleIntervention = (client: ClientHealthItem) => {
    Alert.alert(
      'Schedule Retention Playbook',
      `Trigger automated executive outreach and account review for ${client.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Dispatch Playbook',
          onPress: () =>
            Alert.alert('Playbook Dispatched', 'Retention Agent dispatched intervention task.'),
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Customer Success & Retention"
        subtitle="Health Scores • Churn Prevention • Renewals"
      />

      <ScrollView style={styles.content}>
        {clients.map((client) => (
          <Card key={client.id} style={styles.card}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.clientName}>{client.name}</Text>
                <Text style={styles.arrText}>{client.arr} ARR</Text>
              </View>
              <Badge
                label={`${client.churnRisk.toUpperCase()} CHURN RISK`}
                variant={
                  client.churnRisk === 'low'
                    ? 'success'
                    : client.churnRisk === 'moderate'
                    ? 'warning'
                    : 'danger'
                }
              />
            </View>

            <View style={styles.metricsBox}>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Health Score</Text>
                <Text
                  style={[
                    styles.metricVal,
                    {
                      color:
                        client.healthScore >= 80
                          ? '#4ade80'
                          : client.healthScore >= 60
                          ? '#facc15'
                          : '#f87171',
                    },
                  ]}
                >
                  {client.healthScore} / 100
                </Text>
              </View>

              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Renewal In</Text>
                <Text style={styles.metricVal}>{client.renewalDays} Days</Text>
              </View>

              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Last Contact</Text>
                <Text style={styles.metricVal}>{client.lastTouchpoint}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleIntervention(client)}
            >
              <Text style={styles.actionBtnText}>Trigger Proactive Retention Playbook</Text>
            </TouchableOpacity>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  content: {
    padding: 16,
  },
  card: {
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  clientName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  arrText: {
    color: '#818cf8',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  metricsBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    color: '#64748b',
    fontSize: 11,
    marginBottom: 2,
  },
  metricVal: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '700',
  },
  actionBtn: {
    backgroundColor: '#1f2937',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  actionBtnText: {
    color: '#c7d2fe',
    fontSize: 12,
    fontWeight: '700',
  },
});
