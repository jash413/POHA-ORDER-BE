import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql';
import { Status } from '../../constants/order';
import FeatureToggleService from '../../FeatureToggle/featureToggle.service';
import Context from '../../type/context';
import { checkPermission } from '../../utils/authorization';
import { StandardResponse } from '../User/user.schema';
import {
  CityFilter,
  CityName,
  CreateEditOrderInput,
  Order,
  OrderByCodeInput,
  OrderExcelResponse,
  OrderFilter,
  PaginatedOrder,
  PaginatedSelsPersonList,
  PaginatePendingProductsList,
  PaginateTopBuyersList,
  PendingProductInputType,
  PendingProductOrdersFilter,
  PiDetailsInput,
  SalesPersonListInput,
  SendPiResponse,
  TopSellingProduct,
  TopsellingProductInputType,
  UpdateOrderStatusInput,
  viewPendingProductOrders,
  ViewPendingProductOrdersInput,
  weeklyOrderData,
  weeklyOrderDataInput,
} from './order.schema';
import OrderService from './order.service';

@Resolver()
export default class OrderResolver {
  private featureToggleService: FeatureToggleService;

  constructor(private orderService: OrderService) {
    this.orderService = new OrderService();
    this.featureToggleService = new FeatureToggleService();
  }

  private getAllowedStatuses(user: any): string[] {
    const allowedStatuses: string[] = [];
    if (user.permissions.pendingOrder) allowedStatuses.push(Status.Pending);
    if (user.permissions.proceedOrder) allowedStatuses.push(Status.Proceed);
    if (user.permissions.confirmOrder) allowedStatuses.push(Status.Confirm);
    if (user.permissions.cancelOrder) allowedStatuses.push(Status.Cancelled);
    return allowedStatuses;
  }

  @Authorized()
  @Mutation(() => Order)
  createOrder(
    @Arg('input') input: CreateEditOrderInput,
    @Ctx() context: Context
  ) {
    const { user } = context;
    checkPermission(user, 'createOrder');
    return this.orderService.createOrder(input, context);
  }

  @Authorized()
  @Query(() => Order)
  getOrderByCode(@Arg('input') input: OrderByCodeInput, @Ctx() ctx: Context) {
    const { user } = ctx;

    if (user.role === 'admin') {
      return this.orderService.getOrderByCode(input, Object.values(Status));
    }

    const allowedStatuses = this.getAllowedStatuses(user);
    if (allowedStatuses.length === 0) {
      throw new Error('Permission denied');
    }

    return this.orderService.getOrderByCode(input, allowedStatuses);
  }

  @Authorized()
  @Mutation(() => Order)
  updateOrder(
    @Arg('input') input: CreateEditOrderInput,
    @Ctx() context: Context
  ) {
    const { user } = context;
    if (
      user.role !== 'admin' &&
      !user.permissions.pendingOrder &&
      !user.permissions.proceedOrder
    ) {
      throw new Error('Permission denied');
    }
    return this.orderService.updateOrder(input, context);
  }

  @Authorized()
  @Mutation(() => Order)
  updateOrderStatus(
    @Arg('input') input: UpdateOrderStatusInput,
    @Ctx() context: Context
  ) {
    const { user } = context;

    if (user.role === 'admin') {
      return this.orderService.updateOrderStatus(
        input,
        context,
        Object.values(Status)
      );
    }

    const allowedStatuses = this.getAllowedStatuses(user);
    if (allowedStatuses.length === 0) {
      throw new Error('Permission denied');
    }

    return this.orderService.updateOrderStatus(input, context, allowedStatuses);
  }

  @Authorized()
  @Query(() => PaginatedOrder)
  async orderListing(
    @Ctx() context: Context,
    @Arg('page', () => Number, { nullable: true }) page: number = 1,
    @Arg('perPage', () => Number, { nullable: true }) perPage: number = 10,
    @Arg('filter', () => OrderFilter, { nullable: true }) filter?: OrderFilter
  ) {
    const { user } = context;
    checkPermission(user, 'viewAllOrders');
    return this.orderService.orderListing(page, perPage, filter);
  }

  @Authorized()
  @Query(() => SendPiResponse)
  viewPI(@Arg('orderCode') orderCode: string, @Ctx() context: Context) {
    const { user } = context;
    if (
      user.role !== 'admin' &&
      !user.permissions.cancelOrder &&
      !user.permissions.proceedOrder &&
      !user.permissions.confirmOrder
    ) {
      throw new Error('Permission denied');
    }
    return this.orderService.viewPI(orderCode);
  }

  @Authorized()
  @Query(() => [weeklyOrderData])
  weeklyOrderData(
    @Arg('input') input: weeklyOrderDataInput,
    @Ctx() ctx: Context
  ) {
    const { user } = ctx;
    checkPermission(user, 'viewDashboard');
    return this.orderService.weeklyOrderData(input);
  }

  @Authorized()
  @Query(() => TopSellingProduct)
  topSellingProduct(
    @Arg('input') input: TopsellingProductInputType,
    @Ctx() ctx: Context
  ) {
    const { user } = ctx;
    checkPermission(user, 'viewDashboard');
    return this.orderService.topSellingProduct(input);
  }

  @Authorized()
  @Query(() => PaginatedSelsPersonList)
  salesPersonList(
    @Ctx() ctx: Context,
    @Arg('page', () => Number, { nullable: true }) page: number = 1,
    @Arg('perPage', () => Number, { nullable: true }) perPage: number = 10,
    @Arg('filter', () => SalesPersonListInput, { nullable: true })
    filter?: SalesPersonListInput
  ) {
    const { user } = ctx;
    checkPermission(user, 'viewDashboard');
    return this.orderService.salesPersonList(page, perPage, filter || {});
  }

  @Authorized()
  @Query(() => PaginateTopBuyersList)
  topBuyersList(
    @Ctx() ctx: Context,
    @Arg('page', () => Number, { nullable: true }) page: number = 1,
    @Arg('perPage', () => Number, { nullable: true }) perPage: number = 10,
    @Arg('filter', () => SalesPersonListInput, { nullable: true })
    filter?: SalesPersonListInput
  ) {
    const { user } = ctx;
    checkPermission(user, 'viewDashboard');
    return this.orderService.topBuyersList(page, perPage, filter || {});
  }

  @Authorized()
  @Query(() => PaginatePendingProductsList)
  pendingProductList(
    @Ctx() ctx: Context,
    @Arg('page', () => Number, { nullable: true }) page: number = 1,
    @Arg('perPage', () => Number, { nullable: true }) perPage: number = 10,
    @Arg('filter', () => PendingProductInputType, { nullable: true })
    filter?: PendingProductInputType
  ) {
    const { user } = ctx;
    checkPermission(user, 'viewDashboard');
    return this.orderService.pendingProductList(page, perPage, filter || {});
  }

  @Authorized()
  @Query(() => viewPendingProductOrders)
  viewPendingProductOrderList(
    @Ctx() ctx: Context,
    @Arg('input') input: ViewPendingProductOrdersInput,
    @Arg('page', () => Number, { nullable: true }) page: number = 1,
    @Arg('perPage', () => Number, { nullable: true }) perPage: number = 10,
    @Arg('filter', () => PendingProductOrdersFilter, { nullable: true })
    filter?: PendingProductOrdersFilter
  ) {
    const { user } = ctx;
    checkPermission(user, 'viewDashboard');
    return this.orderService.viewPendingProductOrderList(
      input,
      page,
      perPage,
      filter || {}
    );
  }

  @Authorized()
  @Mutation(() => StandardResponse)
  async sendWhatsAppMessage(
    @Arg('input') input: PiDetailsInput,
    @Ctx() context: Context
  ) {
    const { user } = context;

    // Always check the feature toggle first
    const featureToggle = await this.featureToggleService.getFeatureToggle();
    if (!featureToggle.isEnabled) {
      throw new Error('Sending PI on WhatsApp is currently disabled.');
    }

    // Then check permissions
    if (
      user.role !== 'admin' &&
      !user.permissions.cancelOrder &&
      !user.permissions.proceedOrder &&
      !user.permissions.confirmOrder
    ) {
      throw new Error('Permission denied');
    }

    return this.orderService.sendWhatsAppMessage(input);
  }

  // Get Order Excel File
  @Authorized()
  @Query(() => OrderExcelResponse)
  async getOrderExcelFile(
    @Ctx() ctx: Context,
    @Arg('filter', () => OrderFilter, { nullable: true }) filter?: OrderFilter
  ): Promise<OrderExcelResponse> {
    const { user } = ctx;
    checkPermission(user, 'viewAllOrders');

    const result = await this.orderService.getOrderExcelFile(filter);
    return {
      downloadUrl: result.downloadUrl,
      fileName: result.fileName,
      message: 'Order Excel file generated successfully',
    };
  }

  @Authorized()
  @Query(() => [CityName], { nullable: true })
  async getAllCities(
    @Ctx() ctx: Context,
    @Arg('filter', () => CityFilter, { nullable: true }) filter?: CityFilter
  ): Promise<CityName[]> {
    const { user } = ctx;
    checkPermission(user, 'viewAllOrders');
    return this.orderService.getAllCities(filter || {});
  }
}
