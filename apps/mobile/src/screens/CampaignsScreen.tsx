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

interface CampaignItem {
  id: string;
  name: string;
  channel: 'email' | 'telegram' | 'whatsapp';
  status: 'active' | 'paused' | 'completed';
  audienceSize: number;
  openRate: number;
  replyRate: number;
}

export const CampaignsScreen: React.FC = () => {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([
    {
      id: 'cmp-1',
      name: 'West Africa Logistics Q4 Outbound',
      channel: 'telegram',
      status: 'active',
      audienceSize: 2450,
      openRate: 64.2,
      replyRate: 14.8,
    },
    {
      id: 'cmp-2',
      name: 'Healthcare SaaS Executive Sequence',
      channel: 'email',
      status: 'active',
      audienceSize: 1820,
      openRate: 48.6,
      replyRate: 9.2,
    },
    {
      id: 'cmp-3',
      name: 'Enterprise WhatsApp Product Demo Blast',
      channel: 'whatsapp',
      status: 'paused',
      audienceSize: 3100,
      openRate: 88.1,
      replyRate: 22.4,
    },
  ]);

  const toggleCampaign = (id: string) => {
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const nextStatus = c.status === 'active' ? 'paused' : 'active';
          Alert.alert('Campaign Updated', `${c.name} is now ${nextStatus.toUpperCase()}.`);
          return { ...c, status: nextStatus };
        }
        return c;
      }),
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Engagement Campaigns"
        subtitle="Multichannel Sales Outreach"
      />

      <ScrollView style={styles.content}>
        {campaigns.map((camp) => (
          <Card key={camp.id} style={styles.card}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.campaignName}>{camp.name}</Text>
                <Badge
                  label={camp.channel.toUpperCase()}
                  variant={
                    camp.channel === 'telegram'
                      ? 'primary'
                      : camp.channel === 'whatsapp'
                      ? 'success'
                      : 'neutral'
                  }
                />
              </View>
              <Badge
                label={camp.status}
                variant={camp.status === 'active' ? 'success' : 'warning'}
              />
            </View>

            <View style={styles.metricsRow}>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Audience</Text>
                <Text style={styles.metricVal}>{camp.audienceSize.toLocaleString()}</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Open / View</Text>
                <Text style={styles.metricVal}>{camp.openRate}%</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Reply Rate</Text>
                <Text style={[styles.metricVal, { color: '#4ade80' }]}>{camp.replyRate}%</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                camp.status === 'active' ? styles.pauseBtn : styles.resumeBtn,
              ]}
              onPress={() => toggleCampaign(camp.id)}
            >
              <Text style={styles.actionBtnText}>
                {camp.status === 'active' ? 'Pause Campaign' : 'Resume Campaign'}
              </Text>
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
  campaignName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  metricBox: {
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
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  pauseBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  resumeBtn: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
});
