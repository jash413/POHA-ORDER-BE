import FeatureToggleResolver from '../FeatureToggle/featureToggle.resolver';
import CommonResolver from './Common/common.resolver';
import OrderResolver from './Order/order.resolver';
import PartyResolver from './Party/party.resolver';
import ProductResolver from './Product/product.resolver';
import UserResolver from './User/user.resolver';

export const resolvers = [
  UserResolver,
  CommonResolver,
  PartyResolver,
  ProductResolver,
  OrderResolver,
  FeatureToggleResolver,
] as const;
