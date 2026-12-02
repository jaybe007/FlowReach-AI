import React from 'react';
import { MarketingCommandScreen } from './MarketingCommandScreen';

export const MarketingAiContentScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  return <MarketingCommandScreen navigation={navigation} initialTab="content" />;
};
