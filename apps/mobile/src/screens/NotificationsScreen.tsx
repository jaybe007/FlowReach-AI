import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import { mobilePush } from '../services/push.service';

interface NotificationItem {
  id: string;
  category: 'approvals' | 'leads' | 'deals' | 'messages' | 'system_alerts' | 'general';
  title: string;
  body: string;
  isRead: boolean;
  timeAgo: string;
  deepLink?: string;
}

interface Props {
  navigation: {
    navigate: (route: string, params?: any) => void;
  };
}

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const [filter, setFilter] = useState('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      category: 'approvals',
      title: 'High-Value Proposal Approval Requested',
      body: 'Deal Proposal Agent requests approval for Apex Logistics Global contract ($180,000 ARR).',
      isRead: false,
      timeAgo: '10m ago',
      deepLink: 'flowreach://approvals',
    },
    {
      id: 'notif-2',
      category: 'leads',
      title: 'Hot Lead Discovered via Telegram',
      body: 'Zenith Health Diagnostics matched your Tier-1 Enterprise Ideal Customer Profile (ICP Score: 94).',
      isRead: false,
      timeAgo: '32m ago',
      deepLink: 'flowreach://leads/lead-102',
    },
    {
      id: 'notif-3',
      category: 'deals',
      title: 'Deal Stage Advanced to Negotiation',
      body: 'BlueSky Fintech Ltd opportunity advanced to final contract review.',
      isRead: true,
      timeAgo: '1h ago',
      deepLink: 'flowreach://pipeline',
    },
    {
      id: 'notif-4',
      category: 'system_alerts',
      title: 'Infrastructure Backup Verified',
      body: 'Daily PostgreSQL database and Redis snapshot backup completed with RPO 15m compliance.',
      isRead: true,
      timeAgo: '3h ago',
      deepLink: 'flowreach://dashboard',
    },
  ]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    Alert.alert('Notifications Cleared', 'All notifications have been marked as read.');
  };

  const handleNotificationPress = (item: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
    );

    if (item.deepLink) {
      mobilePush.handleDeepLink(item.deepLink, (route, params) => {
        navigation.navigate(route, params);
      });
    }
  };

  const filtered = notifications.filter(
    (n) => filter === 'all' || n.category === filter,
  );

  return (
    <View style={styles.container}>
      <Header
        title="Notifications Center"
        subtitle={`${notifications.filter((n) => !n.isRead).length} unread alerts`}
        rightActionText="Mark All Read"
        onRightAction={handleMarkAllRead}
      />

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        {['all', 'approvals', 'leads', 'deals', 'system_alerts'].map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.pill, filter === cat && styles.pillActive]}
            onPress={() => setFilter(cat)}
          >
            <Text style={[styles.pillText, filter === cat && styles.pillTextActive]}>
              {cat.replace('_', ' ').toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => handleNotificationPress(item)}>
            <Card style={[styles.card, !item.isRead && styles.unreadCard]}>
              <View style={styles.cardHeader}>
                <Badge
                  label={item.category}
                  variant={
                    item.category === 'approvals'
                      ? 'warning'
                      : item.category === 'system_alerts'
                      ? 'danger'
                      : 'primary'
                  }
                />
                <Text style={styles.timeAgo}>{item.timeAgo}</Text>
              </View>

              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.body}>{item.body}</Text>
            </Card>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  filterBar: {
    flexDirection: 'row',
    padding: 12,
    gap: 6,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#111827',
  },
  pillActive: {
    backgroundColor: '#4f46e5',
  },
  pillText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
  },
  pillTextActive: {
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
    backgroundColor: '#131b2e',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  timeAgo: {
    color: '#64748b',
    fontSize: 11,
  },
  title: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  body: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
  },
});
