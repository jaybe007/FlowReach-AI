import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import { secureStorage } from '../services/storage.service';
import { useMobileAuth } from '../context/AuthContext';

interface TenantItem {
  id: string;
  name: string;
  slug: string;
  countryCode: string;
  currency: string;
  role: string;
  isParent: boolean;
  groupName?: string;
}

export const TenantSwitcherScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  const [selectedTenantId, setSelectedTenantId] = useState<string>('org-ng-01');
  const { switchOrganisation } = useMobileAuth();

  useEffect(() => {
    secureStorage.getActiveOrgId().then((stored) => {
      if (stored) setSelectedTenantId(stored);
    });
  }, []);

  const [tenants] = useState<TenantItem[]>([
    {
      id: 'org-ng-01',
      name: 'FlowReach West Africa Ltd',
      slug: 'flowreach-wa',
      countryCode: 'NG',
      currency: 'NGN',
      role: 'Enterprise Admin',
      isParent: true,
      groupName: 'Apex Holdings Global',
    },
    {
      id: 'org-uk-02',
      name: 'Apex Corporate UK Subsidiary',
      slug: 'apex-uk',
      countryCode: 'GB',
      currency: 'GBP',
      role: 'Subsidiary Director',
      isParent: false,
      groupName: 'Apex Holdings Global',
    },
    {
      id: 'org-us-03',
      name: 'Apex North America LLC',
      slug: 'apex-us',
      countryCode: 'US',
      currency: 'USD',
      role: 'Sales Manager',
      isParent: false,
      groupName: 'Apex Holdings Global',
    },
  ]);

  const activeTenant = tenants.find((t) => t.id === selectedTenantId) || tenants[0];

  const handleSwitchTenant = async (tenant: TenantItem) => {
    setSelectedTenantId(tenant.id);
    await secureStorage.setActiveOrgId(tenant.id);
    if (switchOrganisation) {
      await switchOrganisation(tenant.id);
    }
    Alert.alert('Tenant Context Switched', `Active workspace is now: ${tenant.name} (${tenant.currency})`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Enterprise Tenant Switcher</Text>
          <Text style={styles.subtitle}>Phase 18 Global Multi-Tenant Management</Text>
        </View>

        {/* Conglomerate Group Context Card */}
        <View style={styles.groupCard}>
          <Text style={styles.groupCardLabel}>Enterprise Holding Group</Text>
          <Text style={styles.groupCardName}>{activeTenant.groupName || 'Single Enterprise'}</Text>
          <Text style={styles.groupCardDetail}>
            Consolidated reporting active across 3 international subsidiaries (NG, UK, US).
          </Text>
        </View>

        {/* Active Context Banner */}
        <View style={styles.activeBanner}>
          <View style={styles.activeDot} />
          <View style={styles.activeInfo}>
            <Text style={styles.activeLabel}>Current Active Session:</Text>
            <Text style={styles.activeOrgName}>{activeTenant.name}</Text>
            <Text style={styles.activeRole}>
              Role: {activeTenant.role} • Currency: {activeTenant.currency}
            </Text>
          </View>
        </View>

        {/* Organisation List */}
        <Text style={styles.sectionHeader}>Assigned Organisations & Subsidiaries</Text>

        <View style={styles.tenantList}>
          {tenants.map((t) => {
            const isCurrent = t.id === selectedTenantId;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.tenantCard, isCurrent && styles.tenantCardActive]}
                onPress={() => handleSwitchTenant(t)}
                activeOpacity={0.7}
              >
                <View style={styles.tenantLeft}>
                  <View style={[styles.flagBadge, isCurrent && styles.flagBadgeActive]}>
                    <Text style={styles.flagText}>{t.countryCode}</Text>
                  </View>
                  <View>
                    <Text style={[styles.tenantName, isCurrent && styles.tenantNameActive]}>{t.name}</Text>
                    <Text style={styles.tenantSlug}>
                      {t.slug} • {t.isParent ? 'Parent Holding' : 'Subsidiary'}
                    </Text>
                  </View>
                </View>

                <View style={styles.tenantRight}>
                  {isCurrent ? (
                    <View style={styles.badgeActive}>
                      <Text style={styles.badgeActiveText}>Active</Text>
                    </View>
                  ) : (
                    <Text style={styles.switchButtonText}>Switch</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Subscription & Entitlement Summary */}
        <View style={styles.entitlementCard}>
          <Text style={styles.entitlementTitle}>Active Subscription & Quotas</Text>
          <View style={styles.quotaRow}>
            <Text style={styles.quotaLabel}>Plan Tier:</Text>
            <Text style={styles.quotaValue}>Enterprise Conglomerate</Text>
          </View>
          <View style={styles.quotaRow}>
            <Text style={styles.quotaLabel}>Active Seats:</Text>
            <Text style={styles.quotaValue}>42 / 100 Seats</Text>
          </View>
          <View style={styles.quotaRow}>
            <Text style={styles.quotaLabel}>Custom Domain:</Text>
            <Text style={styles.quotaValue}>crm.apexholdings.co.uk (Active)</Text>
          </View>
          <View style={styles.quotaRow}>
            <Text style={styles.quotaLabel}>Data Residency:</Text>
            <Text style={styles.quotaValue}>Europe (eu-west-1) / NDPA Compliant</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  subtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  groupCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  groupCardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#818CF8',
    textTransform: 'uppercase',
  },
  groupCardName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginTop: 4,
  },
  groupCardDetail: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  activeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    marginRight: 10,
  },
  activeInfo: {
    flex: 1,
  },
  activeLabel: {
    fontSize: 10,
    color: '#6EE7B7',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  activeOrgName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  activeRole: {
    fontSize: 11,
    color: '#CBD5E1',
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tenantList: {
    marginBottom: 20,
  },
  tenantCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  tenantCardActive: {
    borderColor: '#3B82F6',
    backgroundColor: '#1E3A8A',
  },
  tenantLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flagBadge: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  flagBadgeActive: {
    backgroundColor: '#2563EB',
  },
  flagText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  tenantName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F1F5F9',
  },
  tenantNameActive: {
    color: '#FFFFFF',
  },
  tenantSlug: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  tenantRight: {
    marginLeft: 10,
  },
  badgeActive: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeActiveText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  switchButtonText: {
    fontSize: 12,
    color: '#60A5FA',
    fontWeight: '600',
  },
  entitlementCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  entitlementTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 10,
  },
  quotaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  quotaLabel: {
    fontSize: 12,
    color: '#94A3B8',
  },
  quotaValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F1F5F9',
  },
});
