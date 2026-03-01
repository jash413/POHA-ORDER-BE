import { ApolloError } from 'apollo-server-core';
import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql';
import Context from '../../type/context';
import { checkPermission } from '../../utils/authorization';
import paginate from '../../utils/pagination';
import {
  CreateProductInput,
  DeleteProductInput,
  DeleteProductResponse,
  Product,
  ProductExcelResponse,
  ProductModel,
  ProductSearch,
  ProductsList,
} from './product.schema';
import ProductService from './product.service';

@Resolver()
export default class ProductResolver {
  constructor(private productService: ProductService) {
    this.productService = new ProductService();
  }

  @Authorized()
  @Mutation(() => Product)
  createProduct(
    @Arg('input') input: CreateProductInput,
    @Ctx() context: Context
  ) {
    const { user } = context;

    checkPermission(user, 'addProduct');

    return this.productService.createProduct(input, context);
  }

  @Authorized()
  @Query(() => ProductsList)
  async productListing(
    @Ctx() context: Context,
    @Arg('page', () => Number, { nullable: true }) page: number,
    @Arg('perPage', () => Number, { nullable: true }) perPage: number,
    @Arg('filter', () => ProductSearch, { nullable: true })
    filter?: ProductSearch
  ): Promise<ProductsList> {
    try {
      const { user } = context;

      checkPermission(user, 'viewAllProducts');

      if (page && page <= 0) {
        throw new ApolloError('Page must be a positive number', 'INVALID_PAGE');
      }
      if (perPage && perPage <= 0) {
        throw new ApolloError(
          'PerPage must be a positive number',
          'INVALID_PER_PAGE'
        );
      }

      const mongoQuery: any = { ...filter };
      if (mongoQuery?.search?.trim()) {
        const searchRegex = new RegExp(mongoQuery.search, 'i');
        mongoQuery.$or = [{ name: { $regex: searchRegex } }];
        delete mongoQuery.search;
      }
      const sort = { createdAt: -1 };

      return await paginate(
        ProductModel,
        { page: page || 1, perPage: perPage || 10 },
        mongoQuery,
        sort
      );
    } catch (error) {
      throw new ApolloError(
        'Failed to fetch products',
        'PRODUCTS_FETCH_FAILED',
        { error }
      );
    }
  }

  @Authorized()
  @Query(() => ProductExcelResponse)
  async getProductExcelFile(
    @Ctx() context: Context,
    @Arg('filter', () => ProductSearch, { nullable: true })
    filter?: ProductSearch
  ): Promise<ProductExcelResponse> {
    try {
      const { user } = context;

      checkPermission(user, 'viewAllProducts');

      const result = await this.productService.getProductExcelFile(filter);

      return {
        downloadUrl: result.downloadUrl,
        fileName: result.fileName,
        message: 'Excel file generated successfully',
      };
    } catch (error) {
      throw new ApolloError(
        'Failed to generate Excel file',
        'EXCEL_GENERATION_FAILED',
        { error }
      );
    }
  }

  @Authorized()
  @Mutation(() => DeleteProductResponse)
  deleteProduct(
    @Arg('input') input: DeleteProductInput,
    @Ctx() context: Context
  ): Promise<DeleteProductResponse> {
    const { user } = context;
    checkPermission(user, 'deleteProduct');

    return this.productService.deleteProduct(input.id, context);
  }
}
