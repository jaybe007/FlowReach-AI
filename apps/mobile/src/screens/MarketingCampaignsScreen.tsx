import React from 'react';
import { MarketingCommandScreen } from './MarketingCommandScreen';

export const MarketingCampaignsScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  return <MarketingCommandScreen navigation={navigation} initialTab="campaigns" />;
};
