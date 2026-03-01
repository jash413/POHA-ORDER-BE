import { Arg, Authorized, Mutation, Query, Resolver } from 'type-graphql';
import { ROLES } from '../constants';
import { FeatureToggle, FeatureToggleInput } from './featureToggle.schema';
import FeatureToggleService from './featureToggle.service';

@Resolver()
export default class FeatureToggleResolver {
  private featureToggleService: FeatureToggleService;

  constructor() {
    this.featureToggleService = new FeatureToggleService();
  }

  @Authorized([ROLES.ADMIN])
  @Mutation(() => FeatureToggle)
  async updateFeatureToggle(
    @Arg('input') input: FeatureToggleInput
  ): Promise<FeatureToggle> {
    return this.featureToggleService.updateFeatureToggle(input);
  }

  @Authorized([ROLES.ADMIN])
  @Mutation(() => FeatureToggle)
  async createFeatureToggle(
    @Arg('input') input: FeatureToggleInput
  ): Promise<FeatureToggle> {
    return this.featureToggleService.createFeatureToggle(input);
  }

  @Authorized([ROLES.ADMIN])
  @Query(() => FeatureToggle)
  async getFeatureToggle(): Promise<FeatureToggle> {
    return this.featureToggleService.getFeatureToggle();
  }
}
