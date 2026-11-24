import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Linking,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import { syncEngine } from '../services/sync.service';

interface Props {
  route?: {
    params?: {
      lead?: any;
    };
  };
  navigation: {
    goBack: () => void;
  };
}

export const LeadDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const lead = route?.params?.lead || {
    id: 'lead-101',
    businessName: 'Apex Logistics Global',
    contactName: 'David Adeleke',
    businessEmail: 'david@apexlogistics.com',
    businessPhone: '+234 802 334 5566',
    status: 'open',
    leadScore: 88,
    industry: 'Supply Chain & Freight',
  };

  const [noteText, setNoteText] = useState('');

  const handleCall = () => {
    if (lead.businessPhone) {
      Linking.openURL(`tel:${lead.businessPhone}`);
    } else {
      Alert.alert('No Phone', 'This lead has no registered business phone.');
    }
  };

  const handleEmail = () => {
    if (lead.businessEmail) {
      Linking.openURL(`mailto:${lead.businessEmail}`);
    } else {
      Alert.alert('No Email', 'This lead has no registered business email.');
    }
  };

  const handleSaveNote = () => {
    if (!noteText.trim()) return;

    syncEngine.enqueueDraft('deal_note', 'create', {
      leadId: lead.id,
      note: noteText,
      author: 'Mobile User',
    });

    Alert.alert('Note Saved', 'Your interaction note has been staged and enqueued for sync.');
    setNoteText('');
  };

  return (
    <View style={styles.container}>
      <Header
        title={lead.businessName}
        subtitle={lead.contactName || 'Lead Profile'}
        rightActionText="Close"
        onRightAction={() => navigation.goBack()}
      />

      <ScrollView style={styles.content}>
        {/* Top Status & Score Card */}
        <Card>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.label}>LEAD STATUS</Text>
              <Text style={styles.statusVal}>{lead.status.toUpperCase()}</Text>
            </View>
            <View style={styles.alignRight}>
              <Text style={styles.label}>PROPRIETARY SCORE</Text>
              <Badge
                label={`${lead.leadScore} / 100`}
                variant={lead.leadScore >= 80 ? 'success' : 'primary'}
              />
            </View>
          </View>
        </Card>

        {/* Quick Contact Action Buttons */}
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCall}>
            <Text style={styles.actionBtnText}>Call Phone</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleEmail}>
            <Text style={styles.actionBtnText}>Email Contact</Text>
          </TouchableOpacity>
        </View>

        {/* Contact Information Card */}
        <Card>
          <Text style={styles.cardHeading}>Enterprise Details</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Contact Name:</Text>
            <Text style={styles.detailValue}>{lead.contactName || 'Unassigned'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Email:</Text>
            <Text style={styles.detailValue}>{lead.businessEmail || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Phone:</Text>
            <Text style={styles.detailValue}>{lead.businessPhone || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Industry Sector:</Text>
            <Text style={styles.detailValue}>{lead.industry || 'B2B Enterprise'}</Text>
          </View>
        </Card>

        {/* Offline Interaction Notes */}
        <Card>
          <Text style={styles.cardHeading}>Add Interaction Note</Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={4}
            placeholder="Type meeting outcomes, deal notes, or next actions..."
            placeholderTextColor="#64748b"
            value={noteText}
            onChangeText={setNoteText}
          />
          <TouchableOpacity style={styles.saveNoteBtn} onPress={handleSaveNote}>
            <Text style={styles.saveNoteBtnText}>Enqueue Offline Note</Text>
          </TouchableOpacity>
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
  content: {
    padding: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  label: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  statusVal: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 12,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#1f2937',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  actionBtnText: {
    color: '#818cf8',
    fontSize: 14,
    fontWeight: '700',
  },
  cardHeading: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  detailLabel: {
    color: '#94a3b8',
    fontSize: 13,
  },
  detailValue: {
    color: '#f1f5f9',
    fontSize: 13,
    fontWeight: '500',
  },
  textArea: {
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 12,
    color: '#ffffff',
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 90,
  },
  saveNoteBtn: {
    backgroundColor: '#4f46e5',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  saveNoteBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
