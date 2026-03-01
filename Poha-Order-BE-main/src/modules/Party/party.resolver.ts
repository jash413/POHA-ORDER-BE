import { ApolloError } from 'apollo-server-core';
import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql';
import Context from '../../type/context';
import { checkPermission } from '../../utils/authorization';
import paginate from '../../utils/pagination';
import {
  AddEditPartyInput,
  PaginatedParty,
  Party,
  PartyExcelResponse,
  PartyFilter,
  PartyModel,
} from './party.schema';
import PartyService from './party.service';

@Resolver()
export default class PartyResolver {
  constructor(private partyService: PartyService) {
    this.partyService = new PartyService();
  }

  // Add Party
  @Authorized()
  @Mutation(() => Party)
  async addParty(
    @Arg('input') input: AddEditPartyInput,
    @Ctx() ctx: Context
  ): Promise<Party> {
    const { user } = ctx;
    checkPermission(user, 'addParty'); // Reusable permission check
    return this.partyService.addParty(input, ctx);
  }

  // Get all parties
  @Authorized()
  @Query(() => PaginatedParty)
  async Parties(
    @Ctx() ctx: Context,
    @Arg('page', () => Number, { nullable: true }) page: number = 1,
    @Arg('perPage', () => Number, { nullable: true })
    perPage: number = 10,
    @Arg('filter', () => PartyFilter, { nullable: true }) search?: PartyFilter
  ): Promise<PaginatedParty> {
    try {
      const { user } = ctx;
      checkPermission(user, 'viewAllParties'); // Reusable permission check

      const query: any = search?.search?.trim()
        ? { $or: [{ party_name: { $regex: new RegExp(search.search, 'i') } }] }
        : {};

      const sort = { createdAt: -1 };
      const paginatedResult = await paginate(
        PartyModel,
        { page, perPage },
        query,
        sort
      );

      return paginatedResult;
    } catch (error) {
      throw new ApolloError(
        'Failed to fetch parties',
        'FAILED_TO_FETCH_PARTIES',
        { error }
      );
    }
  }

  // Get party by ID
  @Authorized()
  @Query(() => Party)
  async getPartyById(
    @Arg('id') id: string,
    @Ctx() ctx: Context
  ): Promise<Party> {
    const { user } = ctx;
    checkPermission(user, 'viewAllParties'); // Reusable permission check
    return this.partyService.getPartyById(id);
  }

  // Update party
  @Authorized()
  @Mutation(() => Party)
  async updateParty(
    @Arg('input') input: AddEditPartyInput,
    @Ctx() ctx: Context
  ) {
    const { user } = ctx;
    checkPermission(user, 'viewAllParties');
    return this.partyService.updateParty(input);
  }

  // Get Party Excel File
  @Authorized()
  @Query(() => PartyExcelResponse)
  async getPartyExcelFile(
    @Ctx() ctx: Context,
    @Arg('filter', () => PartyFilter, { nullable: true }) filter?: PartyFilter
  ): Promise<PartyExcelResponse> {
    const { user } = ctx;
    checkPermission(user, 'viewAllParties');

    const result = await this.partyService.getPartyExcelFile(filter);
    return {
      downloadUrl: result.downloadUrl,
      fileName: result.fileName,
      message: 'Party Excel file generated successfully',
    };
  }
}
