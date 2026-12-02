import React from 'react';
import { MarketingCommandScreen } from './MarketingCommandScreen';

export const MarketingApprovalsScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  return <MarketingCommandScreen navigation={navigation} initialTab="approvals" />;
};
