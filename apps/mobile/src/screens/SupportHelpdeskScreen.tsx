import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  SafeAreaView,
} from 'react-native';

interface MobileTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  customerName: string;
  priority: 'urgent' | 'high' | 'medium' | 'low';
  status: 'new' | 'assigned' | 'in_progress' | 'waiting_customer' | 'escalated' | 'resolved';
  slaMinutesLeft: number;
  isSlaBreached: boolean;
  aiSentiment: string;
  aiSuggestedReply: string;
  assignedAgent: string;
}

export const SupportHelpdeskScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'urgent' | 'my_tickets' | 'unassigned'>('all');
  const [agentStatus, setAgentStatus] = useState<'online' | 'busy' | 'away' | 'offline'>('online');
  const [selectedTicket, setSelectedTicket] = useState<MobileTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [emergencyShutoff, setEmergencyShutoff] = useState(false);

  const [tickets, setTickets] = useState<MobileTicket[]>([
    {
      id: '1',
      ticketNumber: 'TICK-8901',
      subject: 'Webhook delivery timeouts on European relay',
      customerName: 'Acme Global Corp',
      priority: 'urgent',
      status: 'in_progress',
      slaMinutesLeft: 38,
      isSlaBreached: false,
      aiSentiment: 'frustrated',
      aiSuggestedReply: 'Hello Acme team, our engineers verified a transient latency on EU-West cluster. Traffic is being rerouted now.',
      assignedAgent: 'Marcus Vance',
    },
    {
      id: '2',
      ticketNumber: 'TICK-8902',
      subject: 'White-Label custom domain SSL provisioning question',
      customerName: 'Apex Sovereign Wealth',
      priority: 'high',
      status: 'new',
      slaMinutesLeft: 72,
      isSlaBreached: false,
      aiSentiment: 'neutral',
      aiSuggestedReply: 'Greetings Apex Team, custom domain SSL certificates provision automatically within 15 minutes of DNS verification.',
      assignedAgent: 'Unassigned',
    },
    {
      id: '3',
      ticketNumber: 'TICK-8903',
      subject: 'Discrepancy in monthly metered API usage billing invoice',
      customerName: 'Nexus Logistics UK',
      priority: 'medium',
      status: 'escalated',
      slaMinutesLeft: 180,
      isSlaBreached: false,
      aiSentiment: 'negative',
      aiSuggestedReply: 'Dear Nexus team, your invoice breakdown has been forwarded to Billing. Overages reflect automated enrichment queries.',
      assignedAgent: 'Sarah Jenkins',
    },
  ]);

  const filteredTickets = tickets.filter((t) => {
    if (activeFilter === 'urgent') return t.priority === 'urgent';
    if (activeFilter === 'my_tickets') return t.assignedAgent === 'Marcus Vance';
    if (activeFilter === 'unassigned') return t.assignedAgent === 'Unassigned';
    return true;
  });

  const handleSendReply = () => {
    if (!replyText.trim() || !selectedTicket) return;

    Alert.alert('Reply Sent', `Your response was dispatched to ${selectedTicket.customerName}`);
    setReplyText('');
    setSelectedTicket(null);
  };

  const handleToggleEmergencyShutoff = () => {
    const nextState = !emergencyShutoff;
    setEmergencyShutoff(nextState);
    Alert.alert(
      nextState ? 'Emergency AI Shutoff Activated' : 'AI Helpdesk Resumed',
      nextState
        ? 'All autonomous AI replies are suspended. Human intervention is now strictly required for all tickets.'
        : 'AI Helpdesk automation has resumed standard operating mode.',
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header & Agent Status Bar */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Support Helpdesk</Text>
          <Text style={styles.headerSubtitle}>Phase 19 Omnichannel Mobile Console</Text>
        </View>

        {/* Status Chip */}
        <TouchableOpacity
          style={[
            styles.statusBadge,
            agentStatus === 'online' ? styles.statusOnline : styles.statusOffline,
          ]}
          onPress={() => {
            const next = agentStatus === 'online' ? 'busy' : agentStatus === 'busy' ? 'offline' : 'online';
            setAgentStatus(next);
          }}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: agentStatus === 'online' ? '#10B981' : agentStatus === 'busy' ? '#F59E0B' : '#EF4444' },
            ]}
          />
          <Text style={styles.statusText}>{agentStatus.toUpperCase()}</Text>
        </TouchableOpacity>
      </View>

      {/* Emergency Shutoff Alert Banner if active */}
      {emergencyShutoff && (
        <View style={styles.emergencyBanner}>
          <Text style={styles.emergencyText}>EMERGENCY AI SHUTOFF ACTIVE</Text>
        </View>
      )}

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['all', 'urgent', 'my_tickets', 'unassigned'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, activeFilter === f && styles.filterChipActive]}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.filterChipText, activeFilter === f && styles.filterChipTextActive]}>
              {f === 'all' ? 'All' : f === 'urgent' ? 'Urgent' : f === 'my_tickets' ? 'Mine' : 'Unassigned'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Main Ticket Queue or Selected Ticket View */}
      <ScrollView style={styles.content}>
        {selectedTicket ? (
          <View style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <TouchableOpacity onPress={() => setSelectedTicket(null)}>
                <Text style={styles.backButtonText}>&larr; Back to Queue</Text>
              </TouchableOpacity>
              <Text style={styles.ticketIdBadge}>{selectedTicket.ticketNumber}</Text>
            </View>

            <Text style={styles.detailSubject}>{selectedTicket.subject}</Text>
            <Text style={styles.detailCustomer}>{selectedTicket.customerName}</Text>

            {/* AI Assistant Insight Box */}
            <View style={styles.aiInsightBox}>
              <Text style={styles.aiInsightTitle}>AI Helpdesk Recommendation</Text>
              <Text style={styles.aiInsightBody}>{selectedTicket.aiSuggestedReply}</Text>
              <TouchableOpacity
                style={styles.insertDraftBtn}
                onPress={() => setReplyText(selectedTicket.aiSuggestedReply)}
              >
                <Text style={styles.insertDraftText}>Use Suggested Response</Text>
              </TouchableOpacity>
            </View>

            {/* Agent Reply Box */}
            <Text style={styles.inputLabel}>Agent Response:</Text>
            <TextInput
              style={styles.replyInput}
              multiline
              numberOfLines={4}
              placeholder="Type reply to customer..."
              placeholderTextColor="#64748B"
              value={replyText}
              onChange={(e) => setReplyText(e.nativeEvent.text)}
            />

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.escalateBtn}
                onPress={() => Alert.alert('Escalated', 'Ticket escalated to Tier 3 Engineering')}
              >
                <Text style={styles.escalateBtnText}>Escalate</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.sendBtn} onPress={handleSendReply}>
                <Text style={styles.sendBtnText}>Send Reply</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.ticketList}>
            {filteredTickets.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.ticketCard}
                onPress={() => setSelectedTicket(item)}
              >
                <View style={styles.ticketRow}>
                  <Text style={styles.ticketNumber}>{item.ticketNumber}</Text>
                  <View
                    style={[
                      styles.priorityTag,
                      item.priority === 'urgent' ? styles.urgentTag : styles.mediumTag,
                    ]}
                  >
                    <Text style={styles.priorityText}>{item.priority.toUpperCase()}</Text>
                  </View>
                </View>

                <Text style={styles.ticketSubject} numberOfLines={2}>
                  {item.subject}
                </Text>

                <View style={styles.ticketFooter}>
                  <Text style={styles.customerName}>{item.customerName}</Text>
                  <Text style={styles.slaText}>SLA: {item.slaMinutesLeft}m</Text>
                </View>
              </TouchableOpacity>
            ))}

            {/* Emergency AI Controls Footer */}
            <View style={styles.footerControls}>
              <TouchableOpacity
                style={[styles.shutoffBtn, emergencyShutoff && styles.shutoffBtnActive]}
                onPress={handleToggleEmergencyShutoff}
              >
                <Text style={styles.shutoffBtnText}>
                  {emergencyShutoff ? 'Resume AI Automation' : 'Emergency AI Shutoff'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusOnline: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  statusOffline: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  emergencyBanner: {
    backgroundColor: '#991B1B',
    paddingVertical: 6,
    alignItems: 'center',
  },
  emergencyText: {
    color: '#FEE2E2',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  filterChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#3B82F6',
  },
  filterChipText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  ticketList: {
    paddingBottom: 24,
    gap: 10,
  },
  ticketCard: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  ticketRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  ticketNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38BDF8',
    fontFamily: 'monospace',
  },
  priorityTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  urgentTag: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  mediumTag: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  ticketSubject: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F1F5F9',
    marginBottom: 10,
    lineHeight: 18,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customerName: {
    fontSize: 12,
    color: '#94A3B8',
  },
  slaText: {
    fontSize: 11,
    color: '#F59E0B',
    fontWeight: '600',
  },
  detailCard: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 24,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButtonText: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '600',
  },
  ticketIdBadge: {
    color: '#94A3B8',
    fontFamily: 'monospace',
    fontSize: 12,
  },
  detailSubject: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  detailCustomer: {
    fontSize: 13,
    color: '#38BDF8',
    marginBottom: 14,
  },
  aiInsightBox: {
    backgroundColor: 'rgba(147, 51, 234, 0.1)',
    borderColor: 'rgba(147, 51, 234, 0.3)',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  aiInsightTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C084FC',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  aiInsightBody: {
    fontSize: 12,
    color: '#E2E8F0',
    fontStyle: 'italic',
    lineHeight: 16,
    marginBottom: 8,
  },
  insertDraftBtn: {
    alignSelf: 'flex-start',
  },
  insertDraftText: {
    fontSize: 11,
    color: '#A855F7',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 6,
  },
  replyInput: {
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    color: '#F8FAFC',
    padding: 10,
    fontSize: 13,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  escalateBtn: {
    flex: 1,
    backgroundColor: '#334155',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  escalateBtnText: {
    color: '#F8FAFC',
    fontWeight: '600',
    fontSize: 13,
  },
  sendBtn: {
    flex: 2,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  footerControls: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  shutoffBtn: {
    backgroundColor: '#450A0A',
    borderColor: '#991B1B',
    borderWidth: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  shutoffBtnActive: {
    backgroundColor: '#064E3B',
    borderColor: '#059669',
  },
  shutoffBtnText: {
    color: '#FEE2E2',
    fontSize: 12,
    fontWeight: '700',
  },
});
