import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';

interface MessageThread {
  id: string;
  senderName: string;
  company: string;
  channel: 'telegram' | 'whatsapp' | 'email';
  lastMessage: string;
  timeAgo: string;
  isUnread: boolean;
}

export const UnifiedInboxScreen: React.FC = () => {
  const [activeChannel, setActiveChannel] = useState('all');
  const [threads, setThreads] = useState<MessageThread[]>([
    {
      id: 'th-1',
      senderName: 'David Adeleke',
      company: 'Apex Logistics Global',
      channel: 'telegram',
      lastMessage: 'We reviewed the proposal. Can we schedule a brief tech call regarding API rate limits?',
      timeAgo: '5m ago',
      isUnread: true,
    },
    {
      id: 'th-2',
      senderName: 'Dr. Sarah Jenkins',
      company: 'Zenith Health Diagnostics',
      channel: 'email',
      lastMessage: 'Security compliance documentation received. Legal team will sign the DPA tomorrow.',
      timeAgo: '24m ago',
      isUnread: true,
    },
    {
      id: 'th-3',
      senderName: 'Michael Chen',
      company: 'BlueSky Fintech Ltd',
      channel: 'whatsapp',
      lastMessage: 'Thanks for the demo! Please send over the updated order form for 50 seats.',
      timeAgo: '1h ago',
      isUnread: false,
    },
  ]);

  const [replyText, setReplyText] = useState('');
  const [selectedThread, setSelectedThread] = useState<MessageThread | null>(null);

  const handleSendReply = () => {
    if (!replyText.trim() || !selectedThread) return;
    Alert.alert(
      'Message Dispatched',
      `Sent via ${selectedThread.channel.toUpperCase()} to ${selectedThread.senderName}.`,
    );
    setReplyText('');
    setSelectedThread(null);
  };

  const filtered = threads.filter(
    (t) => activeChannel === 'all' || t.channel === activeChannel,
  );

  return (
    <View style={styles.container}>
      <Header
        title="Unified Mobile Inbox"
        subtitle="Telegram • WhatsApp • Email Omnichannel"
      />

      {/* Channel Filters */}
      <View style={styles.filterRow}>
        {['all', 'telegram', 'whatsapp', 'email'].map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.filterBtn, activeChannel === c && styles.filterBtnActive]}
            onPress={() => setActiveChannel(c)}
          >
            <Text
              style={[
                styles.filterText,
                activeChannel === c && styles.filterTextActive,
              ]}
            >
              {c.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => setSelectedThread(item)}>
            <Card style={[styles.card, item.isUnread && styles.unreadCard]}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.sender}>{item.senderName}</Text>
                  <Text style={styles.company}>{item.company}</Text>
                </View>
                <View style={styles.alignRight}>
                  <Badge
                    label={item.channel}
                    variant={
                      item.channel === 'telegram'
                        ? 'primary'
                        : item.channel === 'whatsapp'
                        ? 'success'
                        : 'neutral'
                    }
                  />
                  <Text style={styles.timeAgo}>{item.timeAgo}</Text>
                </View>
              </View>

              <Text style={styles.msgPreview} numberOfLines={2}>
                {item.lastMessage}
              </Text>
            </Card>
          </TouchableOpacity>
        )}
      />

      {/* Quick Reply Drawer if thread selected */}
      {selectedThread && (
        <View style={styles.replyDrawer}>
          <Text style={styles.replyTitle}>
            Replying to {selectedThread.senderName} ({selectedThread.channel.toUpperCase()})
          </Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.replyInput}
              placeholder="Type rapid reply or use AI suggestion..."
              placeholderTextColor="#64748b"
              value={replyText}
              onChangeText={setReplyText}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={handleSendReply}>
              <Text style={styles.sendBtnText}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  card: {
    marginBottom: 10,
  },
  unreadCard: {
    borderColor: 'rgba(99, 102, 241, 0.4)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  sender: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  company: {
    color: '#818cf8',
    fontSize: 12,
    marginTop: 1,
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  timeAgo: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 4,
  },
  msgPreview: {
    color: '#cbd5e1',
    fontSize: 13,
    lineHeight: 18,
  },
  replyDrawer: {
    backgroundColor: '#111827',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    padding: 12,
  },
  replyTitle: {
    color: '#818cf8',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  replyInput: {
    flex: 1,
    backgroundColor: '#030712',
    borderRadius: 8,
    color: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 8,
  },
  sendBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
