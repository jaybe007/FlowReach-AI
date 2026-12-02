import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface OfflineBannerProps {
  isOffline?: boolean;
  pendingDraftsCount?: number;
  onSyncPress?: () => void;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  isOffline = false,
  pendingDraftsCount = 0,
  onSyncPress,
}) => {
  if (!isOffline && pendingDraftsCount === 0) {
    return null;
  }

  return (
    <View style={[styles.banner, isOffline ? styles.offlineBg : styles.syncBg]}>
      <Text style={styles.text}>
        {isOffline
          ? `Offline Mode • ${pendingDraftsCount} drafts queued`
          : `${pendingDraftsCount} pending draft(s) ready to sync`}
      </Text>
      {onSyncPress && !isOffline && (
        <TouchableOpacity style={styles.syncBtn} onPress={onSyncPress}>
          <Text style={styles.syncBtnText}>Sync Now</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  offlineBg: {
    backgroundColor: '#7f1d1d',
  },
  syncBg: {
    backgroundColor: '#1e3a8a',
  },
  text: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },
  syncBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  syncBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
});
