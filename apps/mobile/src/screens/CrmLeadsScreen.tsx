import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import { mobileApi } from '../services/api.service';
import { syncEngine } from '../services/sync.service';

interface LeadItem {
  id: string;
  businessName: string;
  contactName?: string;
  businessEmail?: string;
  businessPhone?: string;
  status: string;
  leadScore: number;
  industry?: string;
}

interface Props {
  navigation: {
    navigate: (route: string, params?: any) => void;
  };
}

export const CrmLeadsScreen: React.FC<Props> = ({ navigation }) => {
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeads = async () => {
    try {
      const res = await mobileApi.get('/crm/leads', { status: filter === 'all' ? undefined : filter });
      setLeads(res.items || res);
    } catch {
      // Offline fallback mock data
      setLeads([
        {
          id: 'lead-101',
          businessName: 'Apex Logistics Global',
          contactName: 'David Adeleke',
          businessEmail: 'david@apexlogistics.com',
          businessPhone: '+234 802 334 5566',
          status: 'open',
          leadScore: 88,
          industry: 'Supply Chain & Freight',
        },
        {
          id: 'lead-102',
          businessName: 'Zenith Health Diagnostics',
          contactName: 'Sarah Jenkins',
          businessEmail: 's.jenkins@zenithhealth.org',
          businessPhone: '+44 20 7946 0912',
          status: 'in_progress',
          leadScore: 94,
          industry: 'Healthcare Technology',
        },
        {
          id: 'lead-103',
          businessName: 'BlueSky Fintech Ltd',
          contactName: 'Michael Chen',
          businessEmail: 'mchen@blueskyfin.com',
          businessPhone: '+1 415 555 2671',
          status: 'won',
          leadScore: 91,
          industry: 'Financial Services',
        },
      ]);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [filter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLeads();
    setRefreshing(false);
  };

  const handleCreateLead = () => {
    // Quick creation dialog / offline draft creation
    Alert.prompt
      ? Alert.prompt('New Enterprise Lead', 'Enter business name:', [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Save Draft',
            onPress: (name) => {
              if (name) {
                syncEngine.enqueueDraft('lead', 'create', {
                  businessName: name,
                  title: `${name} - Strategic Account`,
                  score: 75,
                  status: 'open',
                });
                Alert.alert('Draft Saved', 'Lead enqueued and will sync to CRM automatically.');
              }
            },
          },
        ])
      : Alert.alert('Create Lead', 'Enter Lead details on the web portal or mobile detail view.');
  };

  const filtered = leads.filter((l) =>
    l.businessName.toLowerCase().includes(search.toLowerCase()) ||
    (l.contactName && l.contactName.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <View style={styles.container}>
      <Header
        title="CRM Enterprise Leads"
        subtitle={`${filtered.length} leads in active pipeline`}
        rightActionText="+ Lead"
        onRightAction={handleCreateLead}
      />

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search company or contact..."
          placeholderTextColor="#64748b"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.filterBar}>
        {['all', 'open', 'in_progress', 'won'].map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.filterPill, filter === s && styles.filterPillActive]}
            onPress={() => setFilter(s)}
          >
            <Text
              style={[
                styles.filterPillText,
                filter === s && styles.filterPillTextActive,
              ]}
            >
              {s.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => navigation.navigate('LeadDetail', { lead: item })}
          >
            <Card style={styles.card}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={styles.companyName}>{item.businessName}</Text>
                  {item.contactName && (
                    <Text style={styles.contactName}>{item.contactName}</Text>
                  )}
                </View>
                <Badge
                  label={`Score: ${item.leadScore}`}
                  variant={item.leadScore >= 80 ? 'success' : 'primary'}
                />
              </View>

              <View style={styles.cardBottom}>
                <Text style={styles.industryText}>{item.industry || 'B2B Enterprise'}</Text>
                <Badge
                  label={item.status}
                  variant={item.status === 'won' ? 'success' : 'neutral'}
                />
              </View>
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
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  searchInput: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    color: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#1f2937',
  },
  filterPillActive: {
    backgroundColor: '#4f46e5',
  },
  filterPillText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  card: {
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  companyName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  contactName: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 8,
  },
  industryText: {
    color: '#64748b',
    fontSize: 12,
  },
});
