import { ApolloError } from 'apollo-server-core';
import { logger } from '../logger';
import {
  FeatureToggle,
  FeatureToggleInput,
  FeatureToggleModel,
} from './featureToggle.schema';

class FeatureToggleService {
  async updateFeatureToggle(input: FeatureToggleInput): Promise<FeatureToggle> {
    try {
      logger.info('Updating feature toggle', {
        new_state: input.isEnabled,
      });

      const featureToggle = await FeatureToggleModel.findOne({});
      if (!featureToggle) {
        logger.warn('Feature toggle not found during update');
        throw new ApolloError(
          'FeatureToggle not found',
          'FEATURE_TOGGLE_NOT_FOUND'
        );
      }
      featureToggle.isEnabled = input.isEnabled;
      await featureToggle.save();

      logger.info('Feature toggle updated successfully', {
        previous_state: !input.isEnabled,
        current_state: input.isEnabled,
      });

      return featureToggle;
    } catch (error) {
      throw new ApolloError(
        'Failed to update FeatureToggle',
        'FAILED_TO_UPDATE_FEATURE_TOGGLE',
        { error }
      );
    }
  }

  async createFeatureToggle(input: FeatureToggleInput): Promise<FeatureToggle> {
    try {
      logger.info('Creating new feature toggle', {
        initial_state: input.isEnabled,
      });

      const featureToggle = await FeatureToggleModel.create({
        isEnabled: input.isEnabled,
      });
      return featureToggle;
    } catch (error) {
      throw new ApolloError(
        'Failed to create FeatureToggle',
        'FAILED_TO_CREATE_FEATURE_TOGGLE',
        { error }
      );
    }
  }

  async getFeatureToggle(): Promise<FeatureToggle> {
    try {
      logger.info('Fetching feature toggle state');

      const featureToggle = await FeatureToggleModel.findOne({});
      if (!featureToggle) {
        logger.warn('No feature toggle configuration found');
        throw new ApolloError(
          'FeatureToggle not found',
          'FEATURE_TOGGLE_NOT_FOUND'
        );
      }
      logger.info('Feature toggle state retrieved', {
        is_enabled: featureToggle.isEnabled,
      });
      return featureToggle;
    } catch (error) {
      logger.error('Failed to fetch feature toggle', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new ApolloError(
        'Failed to fetch FeatureToggle',
        'FAILED_TO_FETCH_FEATURE_TOGGLE',
        { error }
      );
    }
  }
}

export default FeatureToggleService;
