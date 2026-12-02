import React from 'react';
import { MarketingCommandScreen } from './MarketingCommandScreen';

export const MarketingOverviewScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  return <MarketingCommandScreen navigation={navigation} initialTab="overview" />;
};
