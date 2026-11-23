import { SetMetadata } from '@nestjs/common';
import { FeatureKey } from '@flowreach/shared';

export const REQUIRE_FEATURE_KEY = 'require_feature_key';
export const RequireFeature = (feature: FeatureKey) => SetMetadata(REQUIRE_FEATURE_KEY, feature);
