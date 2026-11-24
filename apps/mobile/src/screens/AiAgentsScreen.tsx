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

interface AgentItem {
  id: string;
  name: string;
  type: string;
  status: 'active' | 'paused' | 'running';
  tasksCompleted: number;
  successRate: number;
  lastExecution: string;
}

export const AiAgentsScreen: React.FC = () => {
  const [agents, setAgents] = useState<AgentItem[]>([
    {
      id: 'ag-1',
      name: 'Global Lead Discovery Agent',
      type: 'Market Discovery',
      status: 'active',
      tasksCompleted: 1420,
      successRate: 98.4,
      lastExecution: '4 mins ago',
    },
    {
      id: 'ag-2',
      name: 'Multichannel Outreach Agent',
      type: 'Sales Engagement',
      status: 'running',
      tasksCompleted: 856,
      successRate: 96.1,
      lastExecution: 'Just now',
    },
    {
      id: 'ag-3',
      name: 'Deal Proposal & Pricing Agent',
      type: 'Revenue Operations',
      status: 'active',
      tasksCompleted: 312,
      successRate: 99.2,
      lastExecution: '22 mins ago',
    },
    {
      id: 'ag-4',
      name: 'Customer Success & Retention Agent',
      type: 'Client Retention',
      status: 'paused',
      tasksCompleted: 448,
      successRate: 97.8,
      lastExecution: '2 hours ago',
    },
  ]);

  const toggleAgent = (id: string) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a.id === id) {
          const newStatus = a.status === 'active' || a.status === 'running' ? 'paused' : 'active';
          Alert.alert(
            'Agent Status Changed',
            `${a.name} is now ${newStatus.toUpperCase()}.`,
          );
          return { ...a, status: newStatus };
        }
        return a;
      }),
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="AI Agent Operations"
        subtitle="Autonomous Business Automation"
      />

      <ScrollView style={styles.content}>
        {agents.map((agent) => (
          <Card key={agent.id} style={styles.card}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.agentName}>{agent.name}</Text>
                <Text style={styles.agentType}>{agent.type}</Text>
              </View>
              <Badge
                label={agent.status}
                variant={
                  agent.status === 'running'
                    ? 'success'
                    : agent.status === 'active'
                    ? 'primary'
                    : 'warning'
                }
              />
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Tasks Done</Text>
                <Text style={styles.statVal}>{agent.tasksCompleted}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Success Rate</Text>
                <Text style={styles.statVal}>{agent.successRate}%</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Last Active</Text>
                <Text style={styles.statVal}>{agent.lastExecution}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.controlBtn,
                agent.status === 'paused' ? styles.resumeBtn : styles.pauseBtn,
              ]}
              onPress={() => toggleAgent(agent.id)}
            >
              <Text style={styles.controlBtnText}>
                {agent.status === 'paused' ? '▶ Resume Agent Execution' : '⏸ Pause Agent Execution'}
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
  agentName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  agentType: {
    color: '#818cf8',
    fontSize: 12,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  statBox: {
    alignItems: 'center',
  },
  statLabel: {
    color: '#64748b',
    fontSize: 11,
    marginBottom: 2,
  },
  statVal: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '700',
  },
  controlBtn: {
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
  controlBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
});
