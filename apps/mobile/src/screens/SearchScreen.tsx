import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';

interface SearchResult {
  id: string;
  type: 'lead' | 'deal' | 'message' | 'agent';
  title: string;
  subtitle: string;
  meta: string;
}

interface Props {
  navigation: {
    navigate: (route: string, params?: any) => void;
  };
}

export const SearchScreen: React.FC<Props> = ({ navigation }) => {
  const [query, setQuery] = useState('');

  const mockDatabase: SearchResult[] = [
    {
      id: 'lead-101',
      type: 'lead',
      title: 'Apex Logistics Global',
      subtitle: 'David Adeleke • david@apexlogistics.com',
      meta: 'ICP Score: 88 • Open Lead',
    },
    {
      id: 'dl-1',
      type: 'deal',
      title: 'Omnichannel Enterprise License ($120k)',
      subtitle: 'Apex Logistics Global • 70% Win Prob',
      meta: 'Qualified Stage',
    },
    {
      id: 'th-1',
      type: 'message',
      title: 'API Rate Limits Tech Discussion',
      subtitle: 'Telegram thread with David Adeleke',
      meta: '5m ago',
    },
    {
      id: 'ag-1',
      type: 'agent',
      title: 'Global Lead Discovery Agent',
      subtitle: 'Autonomous discovery workflow',
      meta: 'Active • 98.4% Success',
    },
  ];

  const results = query.trim()
    ? mockDatabase.filter(
        (r) =>
          r.title.toLowerCase().includes(query.toLowerCase()) ||
          r.subtitle.toLowerCase().includes(query.toLowerCase()) ||
          r.meta.toLowerCase().includes(query.toLowerCase()),
      )
    : [];

  const handleSelectResult = (item: SearchResult) => {
    if (item.type === 'lead') {
      navigation.navigate('LeadDetail', { lead: { id: item.id, businessName: item.title } });
    } else if (item.type === 'deal') {
      navigation.navigate('SalesPipeline');
    } else if (item.type === 'message') {
      navigation.navigate('UnifiedInbox');
    } else if (item.type === 'agent') {
      navigation.navigate('AiAgents');
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Global Mobile Search"
        subtitle="Leads • Deals • Omnichannel • Agents"
      />

      <View style={styles.searchBar}>
        <TextInput
          style={styles.input}
          placeholder="Search entire FlowReach ecosystem..."
          placeholderTextColor="#64748b"
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
      </View>

      {query.trim().length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyPrompt}>
            Type a company name, prospect, deal title, or keyword to search across all operational data.
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => `${item.type}-${item.id}`}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => handleSelectResult(item)}>
              <Card style={styles.card}>
                <View style={styles.header}>
                  <Badge
                    label={item.type.toUpperCase()}
                    variant={
                      item.type === 'lead'
                        ? 'primary'
                        : item.type === 'deal'
                        ? 'success'
                        : item.type === 'message'
                        ? 'warning'
                        : 'neutral'
                    }
                  />
                  <Text style={styles.meta}>{item.meta}</Text>
                </View>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.subtitle}>{item.subtitle}</Text>
              </Card>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  searchBar: {
    padding: 16,
  },
  input: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    color: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  card: {
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  meta: {
    color: '#64748b',
    fontSize: 11,
  },
  title: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyPrompt: {
    color: '#64748b',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
});
