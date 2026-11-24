import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Header } from '../components/Header';
import { useMobileAuth } from '../context/AuthContext';
import { MOBILE_APP_CONFIG } from '@flowreach/shared';

export const ProfileOrgScreen: React.FC = () => {
  const { user, logout, switchOrganisation } = useMobileAuth();

  const [biometricsEnabled, setBiometricsEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [approvalsPush, setApprovalsPush] = useState(true);
  const [leadsPush, setLeadsPush] = useState(true);

  const orgs = [
    { id: 'org_primary', name: 'Cloud Current International' },
    { id: 'org_west_africa', name: 'West Africa Commercial Operations' },
    { id: 'org_emea', name: 'EMEA Enterprise Division' },
  ];

  const [activeOrg, setActiveOrg] = useState(user?.activeOrganisationId || 'org_primary');

  const handleSwitchOrg = (orgId: string, orgName: string) => {
    setActiveOrg(orgId);
    switchOrganisation(orgId);
    Alert.alert('Workspace Switched', `Active organization changed to ${orgName}.`);
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out? Your stored offline drafts will be preserved on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
      ],
    );
  };

  const handleRevokeDevice = (deviceName: string) => {
    Alert.alert(
      'Revoke Device Session',
      `Deactivate remote session for "${deviceName}"? The device will immediately be logged out.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke Access',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Session Revoked', `${deviceName} has been revoked.`),
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Settings & Workspace"
        subtitle="Identity • Security • Preferences"
      />

      <ScrollView style={styles.content}>
        {/* User Identity Card */}
        <Card>
          <View style={styles.userRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.firstName?.[0] || 'C'}
                {user?.lastName?.[0] || 'C'}
              </Text>
            </View>
            <View>
              <Text style={styles.userName}>
                {user?.firstName} {user?.lastName}
              </Text>
              <Text style={styles.userEmail}>{user?.email}</Text>
              <View style={styles.badgeRow}>
                <Badge label="Enterprise Admin" variant="primary" />
              </View>
            </View>
          </View>
        </Card>

        {/* Organization Switcher */}
        <Text style={styles.sectionHeading}>Active Workspace / Tenant</Text>
        <Card>
          {orgs.map((org) => (
            <TouchableOpacity
              key={org.id}
              style={[
                styles.orgItem,
                activeOrg === org.id && styles.orgItemActive,
              ]}
              onPress={() => handleSwitchOrg(org.id, org.name)}
            >
              <View>
                <Text
                  style={[
                    styles.orgName,
                    activeOrg === org.id && styles.orgNameActive,
                  ]}
                >
                  {org.name}
                </Text>
                <Text style={styles.orgId}>Tenant ID: {org.id}</Text>
              </View>
              {activeOrg === org.id && (
                <Badge label="Active" variant="success" />
              )}
            </TouchableOpacity>
          ))}
        </Card>

        {/* Biometrics & Security */}
        <Text style={styles.sectionHeading}>Hardware Security & Biometrics</Text>
        <Card>
          <View style={styles.prefRow}>
            <View>
              <Text style={styles.prefLabel}>Face ID / Biometric Unlock</Text>
              <Text style={styles.prefSub}>Unlock mobile session with biometric key</Text>
            </View>
            <Switch
              value={biometricsEnabled}
              onValueChange={setBiometricsEnabled}
              trackColor={{ false: '#374151', true: '#4f46e5' }}
            />
          </View>

          <View style={[styles.prefRow, styles.prefBorder]}>
            <View>
              <Text style={styles.prefLabel}>Master Push Notifications</Text>
              <Text style={styles.prefSub}>Receive urgent mobile push alerts</Text>
            </View>
            <Switch
              value={pushEnabled}
              onValueChange={setPushEnabled}
              trackColor={{ false: '#374151', true: '#4f46e5' }}
            />
          </View>

          <View style={[styles.prefRow, styles.prefBorder]}>
            <View>
              <Text style={styles.prefLabel}>High-Value Approvals</Text>
              <Text style={styles.prefSub}>Instant alert for &gt;$50k ARR proposals</Text>
            </View>
            <Switch
              value={approvalsPush}
              onValueChange={setApprovalsPush}
              trackColor={{ false: '#374151', true: '#4f46e5' }}
            />
          </View>

          <View style={[styles.prefRow, styles.prefBorder]}>
            <View>
              <Text style={styles.prefLabel}>Lead Match Alerts</Text>
              <Text style={styles.prefSub}>Notifications for ICP score &gt; 85 leads</Text>
            </View>
            <Switch
              value={leadsPush}
              onValueChange={setLeadsPush}
              trackColor={{ false: '#374151', true: '#4f46e5' }}
            />
          </View>
        </Card>

        {/* Remote Active Devices */}
        <Text style={styles.sectionHeading}>Active Mobile Devices</Text>
        <Card>
          <View style={styles.deviceRow}>
            <View>
              <Text style={styles.deviceName}>iPhone 15 Pro (Current Device)</Text>
              <Text style={styles.deviceMeta}>iOS 18.1 • Registered Today • Active</Text>
            </View>
            <Badge label="This Device" variant="success" />
          </View>

          <View style={[styles.deviceRow, styles.prefBorder]}>
            <View>
              <Text style={styles.deviceName}>Google Pixel 8</Text>
              <Text style={styles.deviceMeta}>Android 14 • Active 2 days ago</Text>
            </View>
            <TouchableOpacity onPress={() => handleRevokeDevice('Google Pixel 8')}>
              <Text style={styles.revokeText}>Revoke</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Sign Out Action */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
          <Text style={styles.logoutText}>Sign Out of FlowReach AI</Text>
        </TouchableOpacity>

        {/* App Version & Ownership Footer */}
        <View style={styles.footer}>
          <Text style={styles.versionText}>
            {MOBILE_APP_CONFIG.APP_NAME} v{MOBILE_APP_CONFIG.APP_VERSION} (Build {MOBILE_APP_CONFIG.BUILD_NUMBER})
          </Text>
          <Text style={styles.ownerText}>
            Property of Cloud Current International Limited
          </Text>
        </View>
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
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  userName: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  userEmail: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
  },
  badgeRow: {
    marginTop: 6,
  },
  sectionHeading: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 8,
  },
  orgItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  orgItemActive: {
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  orgName: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '600',
  },
  orgNameActive: {
    color: '#818cf8',
    fontWeight: '700',
  },
  orgId: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  prefBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  prefLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  prefSub: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  deviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  deviceName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  deviceMeta: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  revokeText: {
    color: '#f87171',
    fontWeight: '700',
    fontSize: 13,
  },
  logoutBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  logoutText: {
    color: '#f87171',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 32,
  },
  versionText: {
    color: '#64748b',
    fontSize: 12,
  },
  ownerText: {
    color: '#475569',
    fontSize: 11,
    marginTop: 2,
  },
});
