import { Arg, Query } from 'type-graphql';
import { getUploadUriResponse } from './common.schema';
import CommonsService from './commons.services';

export default class CommonResolver {
  constructor(private commonsService: CommonsService) {
    this.commonsService = new CommonsService();
  }

  @Query(() => getUploadUriResponse)
  async getUploadUri(@Arg('filename') filename: string) {
    return this.commonsService.createPresignedUrl(filename);
  }
}
