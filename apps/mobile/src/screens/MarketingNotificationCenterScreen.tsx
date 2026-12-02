import React from 'react';
import { MarketingCommandScreen } from './MarketingCommandScreen';

export const MarketingNotificationCenterScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  return <MarketingCommandScreen navigation={navigation} initialTab="notifications" />;
};
