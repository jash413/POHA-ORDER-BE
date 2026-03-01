import { ApolloError } from 'apollo-server-errors';
import dayjs from 'dayjs';
import ExcelJS from 'exceljs';
import * as fs from 'fs';
import mongoose, { Types } from 'mongoose';
import * as path from 'path';
import { ORDER, OrderStatus, PARTY, STATUS } from '../../constants';
import { logger } from '../../logger';
import Context from '../../type/context';
import { sendAisensyApiRequest } from '../../utils/aisensyApi';
import { generatePIAndPdf } from '../../utils/genratePIAndPDF';
import { generateNewId } from '../../utils/idGenerator';
import { PartyModel } from '../Party/party.schema';
import {
  CityFilter,
  CityName,
  CreateEditOrderInput,
  OrderByCodeInput,
  OrderFilter,
  OrderModel,
  PendingProductInputType,
  PendingProductOrdersFilter,
  PiDetailsInput,
  SalesPersonListInput,
  SendPiResponse,
  TopsellingProductInputType,
  UpdateOrderStatusInput,
  ViewPendingProductOrdersInput,
  weeklyOrderDataInput,
} from './order.schema';

export default class OrderService {
  async createOrder(input: CreateEditOrderInput, context: Context) {
    const { user } = context;
    logger.info('Creating new order', {
      party_id: input.party_id,
      user: `${user.first_name} ${user.last_name}`,
    });

    try {
      const lastOrder = await OrderModel.findOne({}).sort({ createdAt: -1 });
      const lastOrderCode = lastOrder ? lastOrder.order_code : 'O00000';
      const newOrderCode = generateNewId(lastOrderCode);
      const firstOrder = await OrderModel.findOne({ party_id: input.party_id });

      const party = await PartyModel.findOne({ _id: input.party_id });
      if (!party) {
        throw new ApolloError('Party not found', 'PARTY_NOT_FOUND');
      }
      const orders = input.orders.map((order) => {
        return {
          ...order,
          _id: new Types.ObjectId(),
          status: STATUS.Pending,
        };
      });
      return OrderModel.create({
        ...input,
        orders,
        party_type: firstOrder ? PARTY.Old : PARTY.New,
        order_type: input.orders.length > 1 ? ORDER.Part : ORDER.Full,

        created_by: `${user.first_name} ${user.last_name}`,
        order_code: newOrderCode,
        party_contact_number: party.party_contact_number,
      });
    } catch (error) {
      logger.error('Failed to create order', { error });
      throw new ApolloError('Failed to create order', 'ORDER_CREATION_FAILED', {
        error,
      });
    }
  }

  async getOrderByCode(input: OrderByCodeInput, allowedStatuses: string[]) {
    if (input.status && !allowedStatuses.includes(input.status)) {
      throw new ApolloError(
        'Permission denied for this status',
        'INVALID_STATUS'
      );
    }

    const order = await OrderModel.findOne({ order_code: input.orderCode });
    if (!order) {
      throw new ApolloError('Order not found', 'ORDER_NOT_FOUND');
    }

    const filteredOrders = order.orders.filter((orderDetail) => {
      const isAllowed = allowedStatuses.includes(orderDetail.status);

      const matchesInputStatus = input.status
        ? orderDetail.status === input.status
        : true;

      return isAllowed && matchesInputStatus;
    });

    return {
      ...order.toObject(),
      orders: filteredOrders,
    };
  }

  async updateOrder(input: CreateEditOrderInput, context: Context) {
    try {
      const { user } = context;
      const order = await OrderModel.findOne({ order_code: input.orderCode });
      if (!order) {
        throw new ApolloError('Order not found', 'ORDER_NOT_FOUND');
      }

      const updatedOrders = input.orders.map((orderDetail) => {
        if (!orderDetail._id) {
          orderDetail._id = new Types.ObjectId();
        } else if (typeof orderDetail._id === 'string') {
          orderDetail._id = new Types.ObjectId(orderDetail._id);
        }
        if (!orderDetail.status) {
          orderDetail.status = STATUS.Pending as OrderStatus;
        }
        return orderDetail;
      });

      const updatedData = {
        ...order.toObject(),
        ...input,
        orders: updatedOrders,
      };

      logger.info('Updating order', {
        order_code: input.orderCode,
        updated_by: `${user.first_name} ${user.last_name}`,
      });

      return OrderModel.findOneAndUpdate(
        { order_code: input.orderCode },
        updatedData,
        {
          new: true,
          runValidators: true,
          updateAt: new Date(),
          updated_by: `${user.first_name} ${user.last_name}`,
        }
      );
    } catch (error) {
      logger.error('Failed to update order', { error });
      throw new ApolloError('Failed to update order', 'ORDER_UPDATE_FAILED', {
        error,
      });
    }
  }

  async updateOrderStatus(
    input: UpdateOrderStatusInput,
    context: Context,
    allowedStatuses: string[]
  ) {
    const { user } = context;
    logger.info('Updating order status', {
      order_code: input.orderCode,
      new_status: input.status,
      user: `${user.first_name} ${user.last_name}`,
    });

    const order = await OrderModel.findOne({ order_code: input.orderCode });
    if (!order) throw new ApolloError('Order not found', 'ORDER_NOT_FOUND');

    const updatedOrder = order.orders.find(
      (o) => o._id.toString() === input.orderId
    );
    if (!updatedOrder)
      throw new ApolloError('Order not found', 'ORDER_NOT_FOUND');

    if (!allowedStatuses.includes(updatedOrder.status)) {
      throw new ApolloError('Permission denied', 'PERMISSION_DENIED');
    }

    const userName = `${user.first_name} ${user.last_name}`;
    const currentTime = new Date();
    switch (input.status) {
      case 'proceed':
        updatedOrder.send_pi_on = currentTime;
        updatedOrder.send_pi_by = userName;
        updatedOrder.status = input.status;
        break;
      case 'cancelled':
        updatedOrder.cancelled_on = currentTime;
        updatedOrder.cancelled_by = userName;
        updatedOrder.cancelled_note = input.note ?? '';
        updatedOrder.status = input.status;
        break;
      case 'confirm':
        updatedOrder.confirm_on = currentTime;
        updatedOrder.confirm_by = userName;
        updatedOrder.status = input.status;
        break;
      default:
        throw new ApolloError('Invalid status', 'INVALID_STATUS');
    }

    logger.info('Updating order status', {
      order_code: input.orderCode,
      status: input.status,
      updated_by: `${user.first_name} ${user.last_name}`,
    });

    return OrderModel.findOneAndUpdate({ order_code: input.orderCode }, order, {
      new: true,
      runValidators: true,
    });
  }

  async orderListing(page: number, perPage: number, filter?: OrderFilter) {
    try {
      logger.info('Fetching order listing', { page, perPage, filter });

      const query: any = {
        ...(filter?.search?.trim() && {
          $or: [
            { party_name: { $regex: new RegExp(filter.search, 'i') } },
            { order_code: { $regex: new RegExp(filter.search, 'i') } },
            { city: { $regex: new RegExp(filter.search, 'i') } },
          ],
        }),
        ...(filter?.status && {
          'orders.status': {
            $in: filter.status.map((status) => status.toLowerCase()),
          },
        }),
        ...(filter?.orderBy && { order_by: { $in: filter.orderBy } }),

        // ✅ CITY FILTERING LOGIC (Fixed)
        ...(() => {
          const cityConditions = [];

          // Handle dropdown city selection (partial matching for better UX)
          if (filter?.selectedCity?.trim()) {
            cityConditions.push({
              city: {
                $regex: new RegExp(filter.selectedCity.trim(), 'i'), // Partial match
              },
            });
          }

          // Handle multiple cities array (exact matching)
          if (filter?.city && filter.city.length > 0) {
            const validCities = filter.city.filter((c) => c && c.trim());
            if (validCities.length > 0) {
              cityConditions.push({
                city: {
                  $in: validCities.map((c) => new RegExp(`^${c.trim()}$`, 'i')),
                },
              });
            }
          }

          if (cityConditions.length > 0) {
            return { $or: cityConditions };
          }

          return {};
        })(),

        // Other filters
        ...(filter?.orderType && { order_type: { $in: filter.orderType } }),

        ...(filter?.transportType && {
          'orders.transport.type': {
            $in: filter.transportType.map((t) =>
              (t as unknown as string).toLowerCase()
            ),
          },
        }),
        ...(filter?.paymentType && {
          payment_type: { $in: filter.paymentType },
        }),
        ...(filter?.partyType && { party_type: { $in: filter.partyType } }),
        ...(filter?.partyId && { party_id: filter.partyId }),
      };

      if (filter?.startDate && filter?.endDate) {
        query.createdAt = { $gte: filter.startDate, $lt: filter.endDate };
      }

      const sort: any = {};

      if (filter?.sortByDeliveryDate) {
        sort.nearestDeliveryDate = filter.sortByDeliveryDate;
      }

      if (filter?.cancelled_on) {
        sort.cancelled_on = filter.cancelled_on;
      }
      if (filter?.confirm_on) {
        sort.confirm_on = filter.confirm_on;
      }
      if (filter?.send_pi_on) {
        sort.send_pi_on = filter.send_pi_on;
      }
      if (filter?.sortByCreatedOn) {
        sort.createdAt = filter.sortByCreatedOn;
      }
      if (Object.keys(sort).length === 0) {
        sort.order_code = -1;
      }

      // Aggregation pipeline to calculate nearest delivery date and include required fields
      const aggregationPipeline = [
        { $match: query },
        {
          $addFields: {
            nearestDeliveryDate: {
              $min: '$orders.delivery_date',
            },
            cancelled_on: { $min: '$orders.cancelled_on' },
            confirm_on: { $min: '$orders.confirm_on' },
            send_pi_on: { $min: '$orders.send_pi_on' },
          },
        },
        { $sort: sort },
        { $skip: (page - 1) * perPage },
        { $limit: perPage },
        {
          $project: {
            _id: 1,
            order_code: 1,
            city: 1,
            state: 1,
            party_name: 1,
            contact_by: 1,
            address: 1,
            note: 1,
            party_contact_number: 1,
            order_by: 1,
            order_type: 1,
            delivery_date: '$nearestDeliveryDate',
            remaining_days: {
              $cond: {
                if: {
                  $lt: [
                    {
                      $subtract: [
                        { $toDate: '$nearestDeliveryDate' },
                        new Date(),
                      ],
                    },
                    0,
                  ],
                },
                then: 'Expired',
                else: {
                  $concat: [
                    {
                      $toString: {
                        $ceil: {
                          $divide: [
                            {
                              $subtract: [
                                { $toDate: '$nearestDeliveryDate' },
                                new Date(),
                              ],
                            },
                            1000 * 60 * 60 * 24,
                          ],
                        },
                      },
                    },
                    ' Days',
                  ],
                },
              },
            },
            transport_type: { $first: '$orders.transport.type' },
            party_type: 1,
            payment_type: 1,
            created_by: 1,
            created_on: '$createdAt',
            status: { $first: '$orders.status' },
            send_pi_on: { $first: '$orders.send_pi_on' },
            send_pi_by: { $first: '$orders.send_pi_by' },
            confirm_on: { $first: '$orders.confirm_on' },
            confirm_by: { $first: '$orders.confirm_by' },
            cancelled_on: { $first: '$orders.cancelled_on' },
            cancelled_by: { $first: '$orders.cancelled_by' },
            cancelled_note: { $first: '$orders.cancelled_note' },
          },
        },
      ];

      const [items, totalItems] = await Promise.all([
        OrderModel.aggregate(aggregationPipeline).exec(),
        OrderModel.countDocuments(query).exec(),
      ]);

      return {
        items,
        paginationInfo: {
          totalItems,
        },
      };
    } catch (error) {
      logger.error('Failed to fetch order listing', {
        error: error instanceof Error ? error.message : 'Unknown error',
        page,
        perPage,
        filter,
      });
      throw new ApolloError(
        'Failed to fetch Order Listing',
        'FAILED_TO_FETCH_ORDER_LISTING',
        { error }
      );
    }
  }

  async viewPI(orderId: string): Promise<SendPiResponse> {
    try {
      const { downloadUrl } = await generatePIAndPdf(orderId);
      return {
        status: true,
        url: downloadUrl,
      };
    } catch (error) {
      logger.error('Failed to send PI', { error });
      throw new ApolloError('Failed to send PI', 'SEND_PI_FAILED', {
        error,
      });
    }
  }

  async weeklyOrderData({ query_month }: weeklyOrderDataInput) {
    try {
      const parsedDate = dayjs(query_month);

      const month = parsedDate.month() + 1;
      const year = parsedDate.year();

      const endOfMonth = dayjs(query_month).endOf('month');

      const totalDaysInMonth = endOfMonth.date();
      const totalWeeksInMonth = Math.ceil(totalDaysInMonth / 7);

      const aggregatedData = await OrderModel.aggregate([
        {
          $match: {
            $expr: {
              $and: [
                { $eq: [{ $month: '$createdAt' }, month] },
                { $eq: [{ $year: '$createdAt' }, year] },
              ],
            },
          },
        },
        {
          $addFields: {
            dayOfMonth: { $dayOfMonth: '$createdAt' },
          },
        },
        {
          $addFields: {
            weekOfMonth: {
              $ceil: { $divide: ['$dayOfMonth', 7] },
            },
          },
        },
        {
          $unwind: '$orders',
        },
        {
          $group: {
            _id: {
              weekOfMonth: '$weekOfMonth',
            },
            total_orders: { $sum: 1 },
            pending_orders: {
              $sum: {
                $cond: [{ $eq: ['$orders.status', STATUS.Pending] }, 1, 0],
              },
            },
            proceed_orders: {
              $sum: {
                $cond: [{ $eq: ['$orders.status', STATUS.Proceed] }, 1, 0],
              },
            },
            confirmed_orders: {
              $sum: {
                $cond: [{ $eq: ['$orders.status', STATUS.Confirm] }, 1, 0],
              },
            },
            cancelled_orders: {
              $sum: {
                $cond: [{ $eq: ['$orders.status', STATUS.Cancelled] }, 1, 0],
              },
            },
          },
        },
        {
          $project: {
            week: '$_id.weekOfMonth',
            total_orders: 1,
            pending_orders: 1,
            proceed_orders: 1,
            confirmed_orders: 1,
            cancelled_orders: 1,
            _id: 0,
          },
        },
      ]);

      const weekDataMap = new Map(
        aggregatedData.map((data) => [data.week, data])
      );

      const weeklyData = [];

      for (let week = 1; week <= totalWeeksInMonth; week++) {
        if (weekDataMap.has(week)) {
          weeklyData.push(weekDataMap.get(week));
        } else {
          weeklyData.push({
            week,
            total_orders: 0,
            pending_orders: 0,
            proceed_orders: 0,
            confirmed_orders: 0,
            cancelled_orders: 0,
          });
        }
      }

      return weeklyData;
    } catch (error) {
      logger.error('Failed to fetch weekly order data', { error });
      throw new ApolloError(
        'Failed to fetch weekly order data',
        'FAILED_TO_FETCH_WEEKLY_ORDER_DATA',
        {
          error,
        }
      );
    }
  }

  async topSellingProduct(input: TopsellingProductInputType) {
    try {
      const { basis, date } = input;
      let startDate, endDate;

      switch (basis) {
        case 'daily':
          startDate = dayjs(date).startOf('day').toDate();
          endDate = dayjs(date).endOf('day').toDate();
          break;
        case 'monthly':
          startDate = dayjs(date).startOf('month').toDate();
          endDate = dayjs(date).endOf('month').toDate();
          break;
        case 'yearly':
          startDate = dayjs(date).startOf('year').toDate();
          endDate = dayjs(date).endOf('year').toDate();
          break;
        default:
          throw new ApolloError('Invalid basis', 'INVALID_BASIS');
      }

      const aggregatedData = await OrderModel.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: endDate },
            'orders.status': STATUS.Confirm,
          },
        },
        {
          $unwind: '$orders',
        },
        {
          $unwind: '$orders.products',
        },
        {
          $group: {
            _id: '$orders.products.product_id',
            product_name: { $first: '$orders.products.product_name' },
            total_product_weight: { $sum: '$orders.products.weight' },
          },
        },
        {
          $sort: { total_product_weight: -1 },
        },
        {
          $limit: 10,
        },
        {
          $group: {
            _id: null,
            products: {
              $push: {
                product_name: '$product_name',
                total_product_weight: '$total_product_weight',
              },
            },
            total_weight: { $sum: '$total_product_weight' },
          },
        },
        {
          $project: {
            _id: 0,
            products: 1,
            total_weight: 1,
          },
        },
      ]);

      return aggregatedData[0] || { products: [], total_weight: 0 };
    } catch (error) {
      logger.error('Failed to fetch top-selling products', { error });
      throw new ApolloError(
        'Failed to fetch top-selling products',
        'FAILED_TO_FETCH_TOP_SELLING_PRODUCTS',
        {
          error,
        }
      );
    }
  }

  async salesPersonList(
    page: number,
    perPage: number,
    filter: SalesPersonListInput
  ) {
    try {
      const match: any = { 'orders.status': 'confirm' };
      if (filter?.name) {
        match.contact_by = { $regex: new RegExp(filter.name, 'i') };
      }
      if (filter?.startDate && filter?.endDate) {
        match.createdAt = {
          $gte: new Date(filter.startDate),
          $lt: new Date(filter.endDate),
        };
      }

      const sort: any = {};
      if (filter?.sortByTotalOrders) {
        sort.total_no_of_orders = filter.sortByTotalOrders;
      }
      if (filter?.sortByTotalAmount) {
        sort.total_amount = filter.sortByTotalAmount;
      }

      if (Object.keys(sort).length === 0) {
        sort.total_amount = -1;
      }

      const aggregationPipeline: mongoose.PipelineStage[] = [
        { $match: match },
        { $unwind: '$orders' },
        { $match: { 'orders.status': 'confirm' } },
        {
          $group: {
            _id: '$contact_by',
            total_no_of_orders: { $sum: 1 },
            total_amount: { $sum: '$orders.total_amount' },
          },
        },
        {
          $project: {
            sales_person_name: '$_id',
            total_no_of_orders: 1,
            total_amount: 1,
          },
        },
        { $sort: sort },
        { $skip: (page - 1) * perPage },
        { $limit: perPage },
      ];

      const salesPersons = await OrderModel.aggregate(aggregationPipeline);
      const totalItems = await OrderModel.aggregate([
        { $match: match },
        { $unwind: '$orders' },
        { $match: { 'orders.status': 'confirm' } },
        {
          $group: {
            _id: '$contact_by',
          },
        },
        { $count: 'total' },
      ]);

      return {
        items: salesPersons,
        paginationInfo: {
          totalItems: totalItems[0]?.total || 0,
        },
      };
    } catch (error) {
      logger.error('Failed to fetch sales person list', { error });
      throw new ApolloError(
        'Failed to fetch sales person list',
        'FAILED_TO_FETCH_SALES_PERSON_LIST',
        {
          error,
        }
      );
    }
  }

  async topBuyersList(
    page: number,
    perPage: number,
    filter: SalesPersonListInput
  ) {
    try {
      const match: any = { 'orders.status': 'confirm' };
      if (filter?.name) {
        match.party_name = { $regex: new RegExp(filter.name, 'i') };
      }
      if (filter?.startDate && filter?.endDate) {
        match.createdAt = {
          $gte: new Date(filter.startDate),
          $lt: new Date(filter.endDate),
        };
      }

      const sort: any = {};
      if (filter?.sortByTotalOrders) {
        sort.total_no_of_orders = filter.sortByTotalOrders;
      }
      if (filter?.sortByTotalAmount) {
        sort.total_amount = filter.sortByTotalAmount;
      }

      if (Object.keys(sort).length === 0) {
        sort.total_amount = -1;
      }

      const aggregationPipeline: mongoose.PipelineStage[] = [
        { $match: match },
        { $unwind: '$orders' },
        { $match: { 'orders.status': 'confirm' } },
        {
          $group: {
            _id: '$party_id',
            party_name: { $first: '$party_name' },
            total_no_of_orders: { $sum: 1 },
            total_amount: { $sum: '$orders.total_amount' },
            party_contact_number: { $first: '$party_contact_number' },
            address: { $first: '$address' },
            city: { $first: '$city' },
            state: { $first: '$state' },
            contact_person_to: { $first: '$contact_by' },
          },
        },
        {
          $lookup: {
            from: 'parties',
            localField: 'party_contact_number',
            foreignField: 'party_contact_number',
            as: 'party_details',
          },
        },
        {
          $unwind: {
            path: '$party_details',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            party_name: 1,
            total_no_of_orders: 1,
            total_amount: 1,
            party_contact_number: 1,
            address: 1,
            city: 1,
            state: 1,
            pincode: { $ifNull: ['$party_details.pincode', ''] },
            contact_person_to: 1,
          },
        },
        { $sort: sort || 1 },
        { $skip: (page - 1) * perPage },
        { $limit: perPage },
      ];

      const topBuyers = await OrderModel.aggregate(aggregationPipeline);

      const totalItems = await OrderModel.aggregate([
        { $match: match },
        { $unwind: '$orders' },
        { $match: { 'orders.status': 'confirm' } },
        {
          $group: {
            _id: '$party_id',
          },
        },
        { $count: 'total' },
      ]);

      return {
        items: topBuyers,
        paginationInfo: {
          totalItems: totalItems[0]?.total || 0,
        },
      };
    } catch (error) {
      logger.error('Failed to fetch top buyers list', { error });
      throw new ApolloError(
        'Failed to fetch top buyers list',
        'FAILED_TO_FETCH_TOP_BUYERS_LIST',
        {
          error,
        }
      );
    }
  }

  async pendingProductList(
    page: number,
    perPage: number,
    filter: PendingProductInputType
  ) {
    try {
      const pipeline: mongoose.PipelineStage[] = [
        { $unwind: '$orders' },
        { $match: { 'orders.status': 'pending' } },
        { $unwind: '$orders.products' },

        // ADD THIS STAGE: Convert string product_id to ObjectId
        {
          $addFields: {
            'orders.products.product_id_obj': {
              $toObjectId: '$orders.products.product_id',
            },
          },
        } as mongoose.PipelineStage.AddFields,

        // Update lookup to use the converted ObjectId field
        {
          $lookup: {
            from: 'products',
            localField: 'orders.products.product_id_obj', // ← Use converted field
            foreignField: '_id',
            as: 'productInfo',
          },
        } as mongoose.PipelineStage.Lookup,

        { $unwind: '$productInfo' },

        // Apply filters
        ...(filter?.product_name
          ? [
              {
                $match: {
                  'orders.products.product_name': {
                    $regex: new RegExp(filter.product_name, 'i'),
                  },
                },
              } as mongoose.PipelineStage.Match,
            ]
          : []),

        ...(filter?.hsn_code
          ? [
              {
                $match: {
                  'productInfo.hsn_code': {
                    $regex: new RegExp(filter.hsn_code, 'i'),
                  },
                },
              } as mongoose.PipelineStage.Match,
            ]
          : []),

        {
          $group: {
            _id: {
              product_id: '$orders.products.product_id', // Keep original string id
              product_name: '$orders.products.product_name',
              hsn_code: '$productInfo.hsn_code',
            },
            total_bharti: { $sum: '$orders.products.bags' },
            total_weight: { $sum: '$orders.products.weight' },
          },
        } as mongoose.PipelineStage.Group,

        {
          $project: {
            product_id: '$_id.product_id',
            product_name: '$_id.product_name',
            hsn_code: '$_id.hsn_code',
            total_bharti: 1,
            total_weight: 1,
            _id: 0,
          },
        } as mongoose.PipelineStage.Project,

        { $sort: { total_bharti: -1 } },
        { $skip: (page - 1) * perPage },
        { $limit: perPage },
      ];

      const products = await OrderModel.aggregate(pipeline);

      // Apply the same fix to your count pipeline
      const countPipeline = [
        { $unwind: '$orders' },
        { $match: { 'orders.status': 'pending' } },
        { $unwind: '$orders.products' },

        // Add the same conversion here
        {
          $addFields: {
            'orders.products.product_id_obj': {
              $toObjectId: '$orders.products.product_id',
            },
          },
        },

        {
          $lookup: {
            from: 'products',
            localField: 'orders.products.product_id_obj',
            foreignField: '_id',
            as: 'productInfo',
          },
        },
        { $unwind: '$productInfo' },

        // Apply same filters...
        ...(filter?.product_name
          ? [
              {
                $match: {
                  'orders.products.product_name': {
                    $regex: new RegExp(filter.product_name, 'i'),
                  },
                },
              },
            ]
          : []),

        ...(filter?.hsn_code
          ? [
              {
                $match: {
                  'productInfo.hsn_code': {
                    $regex: new RegExp(filter.hsn_code, 'i'),
                  },
                },
              },
            ]
          : []),

        {
          $group: {
            _id: '$orders.products.product_id',
          },
        },
        { $count: 'total' },
      ];

      const totalItemsArr = await OrderModel.aggregate(countPipeline);
      const totalItems = totalItemsArr.length > 0 ? totalItemsArr[0].total : 0;

      return {
        items: products,
        paginationInfo: {
          totalItems,
        },
      };
    } catch (error) {
      logger.error('Failed to fetch pending product list', { error });
      throw new ApolloError(
        'Failed to fetch pending product list',
        'FAILED_TO_FETCH_PENDING_PRODUCT_LIST',
        { error }
      );
    }
  }

  async viewPendingProductOrderList(
    input: ViewPendingProductOrdersInput,
    page: number,
    perPage: number,
    filter?: PendingProductOrdersFilter
  ) {
    try {
      const pipeline: mongoose.PipelineStage[] = [
        { $unwind: '$orders' },
        { $match: { 'orders.status': 'pending' } },
        { $unwind: '$orders.products' },
        {
          $match: {
            'orders.products.product_id': input.productId,
          },
        },
        ...(filter?.city
          ? [
              {
                $match: {
                  city: {
                    $regex: new RegExp(filter.city, 'i'),
                  },
                },
              } as mongoose.PipelineStage.Match,
            ]
          : []),
        ...(filter?.search
          ? [
              {
                $match: {
                  $or: [
                    {
                      city: {
                        $regex: new RegExp(filter.search, 'i'),
                      },
                    },
                    {
                      party_name: {
                        $regex: new RegExp(filter.search, 'i'),
                      },
                    },
                  ],
                },
              } as mongoose.PipelineStage.Match,
            ]
          : []),
        {
          $project: {
            _id: 1,
            order_code: 1,
            city: 1,
            party_name: 1,
            status: '$orders.status',
            delivery_date: '$orders.delivery_date',
            remaining_days: {
              $cond: {
                if: {
                  $lt: [
                    {
                      $subtract: [
                        { $toDate: '$orders.delivery_date' },
                        new Date(),
                      ],
                    },
                    0,
                  ],
                },
                then: 'Expired',
                else: {
                  $concat: [
                    {
                      $toString: {
                        $ceil: {
                          $divide: [
                            {
                              $subtract: [
                                { $toDate: '$orders.delivery_date' },
                                new Date(),
                              ],
                            },
                            1000 * 60 * 60 * 24,
                          ],
                        },
                      },
                    },
                    ' Days',
                  ],
                },
              },
            },
            product_id: '$orders.products.product_id',
            product_name: '$orders.products.product_name',
            bags: '$orders.products.bags',
          },
        } as mongoose.PipelineStage.Project,
        { $sort: { bags: -1 } },
        { $skip: (page - 1) * perPage },
        { $limit: perPage },
      ];

      const orders = await OrderModel.aggregate(pipeline);

      const countPipeline = [
        { $unwind: '$orders' },
        { $match: { 'orders.status': 'pending' } },
        { $unwind: '$orders.products' },
        {
          $match: {
            'orders.products.product_id': input.productId,
          },
        },
        // Add the city filter to count pipeline
        ...(filter?.city
          ? [
              {
                $match: {
                  city: {
                    $regex: new RegExp(filter.city, 'i'),
                  },
                },
              } as mongoose.PipelineStage.Match,
            ]
          : []),
        ...(filter?.search
          ? [
              {
                $match: {
                  $or: [
                    {
                      city: {
                        $regex: new RegExp(filter.search, 'i'),
                      },
                    },
                    {
                      party_name: {
                        $regex: new RegExp(filter.search, 'i'),
                      },
                    },
                  ],
                },
              } as mongoose.PipelineStage.Match,
            ]
          : []),
        { $count: 'total' },
      ];

      const totalItemsArr = await OrderModel.aggregate(countPipeline);
      const totalItems = totalItemsArr[0]?.total || 0;

      return {
        items: orders,
        paginationInfo: {
          totalItems,
        },
      };
    } catch (error) {
      logger.error('Failed to fetch view pending product order list', {
        error,
      });
      throw new ApolloError(
        'Failed to fetch view pending product order list',
        'FAILED_TO_FETCH_VIEW_PENDING_PRODUCT_ORDER_LIST',
        {
          error,
        }
      );
    }
  }

  async sendWhatsAppMessage(input: PiDetailsInput) {
    try {
      logger.info('Sending WhatsApp message with PI', {
        orderId: input.orderId,
      });

      const { res, downloadUrl } = await generatePIAndPdf(input.orderId);
      const apiKey = process.env.WHATSAPP_AISENSY_API_KEY as string;
      const campaignName = 'poha_whatsapp_pi';
      const userName = res.party_name;
      const destination = String(res.party_contact);
      const media = {
        url: downloadUrl,
        filename: `PI_${res.order_code}`,
      };
      const templateParams = [res.order_code];

      const payload = {
        apiKey,
        campaignName,
        destination,
        userName,
        media,
        templateParams,
      };

      const response = await sendAisensyApiRequest(payload);

      if (response.data.success !== 'true') {
        logger.error('WhatsApp API returned error', {
          order_code: res.order_code,
          error: response.data.message,
        });
        throw new Error(
          response.data.message || 'Failed to send WhatsApp message'
        );
      }

      logger.info('WhatsApp message sent successfully', {
        order_code: res.order_code,
        party_name: res.party_name,
        party_contact: res.party_contact,
      });

      return {
        status: true,
        message: 'WhatsApp message sent successfully',
      };
    } catch (error) {
      logger.error('Failed to send WhatsApp message', { error });
      throw new ApolloError(
        'Failed to send WhatsApp message',
        'SEND_WHATSAPP_FAILED',
        { error }
      );
    }
  }

  async getOrderExcelFile(
    filter?: OrderFilter
  ): Promise<{ downloadUrl: string; fileName: string }> {
    try {
      logger.info('Generating order Excel file', {
        filter: filter || 'no filter',
      });

      // Build query based on filter
      const query: any = {};

      // Search
      if (filter?.search?.trim()) {
        const searchRegex = new RegExp(filter.search, 'i');
        query.$or = [
          { order_code: { $regex: searchRegex } },
          { party_name: { $regex: searchRegex } },
          { city: { $regex: searchRegex } },
          { state: { $regex: searchRegex } },
        ];
      }

      // Status (lowercase)
      if (filter?.status && filter.status.length > 0) {
        const statusValues = filter.status.map((status) =>
          status.toLowerCase()
        );
        query['orders.status'] = { $in: statusValues };
      }

      // Order By (Sales Person, Broker, Party)
      if (filter?.orderBy && filter.orderBy.length > 0) {
        query.order_by = { $in: filter.orderBy };
      }

      const buildCityFilter = () => {
        const cityConditions = [];

        if (filter?.selectedCity?.trim()) {
          cityConditions.push({
            city: {
              $regex: new RegExp(filter.selectedCity.trim(), 'i'), // Partial match
            },
          });
        }

        if (filter?.city && filter.city.length > 0) {
          const validCities = filter.city.filter((c) => c && c.trim());
          if (validCities.length > 0) {
            cityConditions.push({
              city: {
                $in: validCities.map((c) => new RegExp(`^${c.trim()}$`, 'i')),
              },
            });
          }
        }

        if (cityConditions.length > 0) {
          return { $or: cityConditions };
        }

        return {};
      };

      const cityFilter = buildCityFilter();
      Object.assign(query, cityFilter);

      // Order Type (Part, Full)
      if (filter?.orderType && filter.orderType.length > 0) {
        query.order_type = {
          $in: filter.orderType.map((t) => t.toLowerCase()),
        };
      }

      // Transport Type (Party, Company, Our Truck)
      if (filter?.transportType && filter.transportType.length > 0) {
        // Normalize: lowercase, replace underscores and spaces
        const normalizedTransportTypes = filter.transportType.map((t) =>
          (t as unknown as string)
            .toLowerCase()
            .replace(/[_\s]+/g, ' ')
            .trim()
        );
        // Query for both 'our truck' and 'our_truck' style
        query['orders.transport.type'] = {
          $in: [
            ...normalizedTransportTypes,
            ...normalizedTransportTypes.map((t) => t.replace(/ /g, '_')),
          ],
        };
      }

      // Party Type (old, new)
      if (filter?.partyType && filter.partyType.length > 0) {
        query.party_type = { $in: filter.partyType };
      }

      // Payment Type (prepaid, postpaid)
      if (filter?.paymentType && filter.paymentType.length > 0) {
        query.payment_type = { $in: filter.paymentType };
      }

      // Created On date range
      if (filter?.startDate && filter?.endDate) {
        query.createdAt = {
          $gte: new Date(filter.startDate),
          $lte: new Date(filter.endDate),
        };
      }

      // Sorting (match orderListing logic)
      const sort: any = {};
      if (filter?.sortByDeliveryDate) {
        sort.nearestDeliveryDate = filter.sortByDeliveryDate;
      }
      if (filter?.cancelled_on) {
        sort.cancelled_on = filter.cancelled_on;
      }
      if (filter?.confirm_on) {
        sort.confirm_on = filter.confirm_on;
      }
      if (filter?.send_pi_on) {
        sort.send_pi_on = filter.send_pi_on;
      }
      if (filter?.sortByCreatedOn) {
        sort.createdAt = filter.sortByCreatedOn;
      }
      if (Object.keys(sort).length === 0) {
        sort.order_code = -1;
      }

      // Aggregation pipeline to calculate nearest delivery date and include required fields (match orderListing logic)
      const aggregationPipeline = [
        { $match: query },
        {
          $addFields: {
            nearestDeliveryDate: { $min: '$orders.delivery_date' },
            cancelled_on: { $min: '$orders.cancelled_on' }, // changed from $first to $min
            confirm_on: { $min: '$orders.confirm_on' }, // changed from $first to $min
            send_pi_on: { $min: '$orders.send_pi_on' },
          },
        },
        { $sort: sort },
      ];

      // Fetch orders using aggregation
      const orders = await OrderModel.aggregate(aggregationPipeline);

      logger.info('Orders fetched for Excel export', {
        total_orders: orders.length, // Total number of orders fetched
        filter_applied: !!filter?.search,
        status_filter: filter?.status,
        query_used: JSON.stringify(query),
        sort_used: JSON.stringify(sort),
      });

      // Create Excel workbook
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Orders');

      // Set column widths first
      worksheet.columns = [
        { width: 8 }, // S.No.
        { width: 16 }, // Order Code
        { width: 24 }, // Party Name
        { width: 16 }, // Contact Number
        { width: 14 }, // City
        { width: 14 }, // State
        { width: 14 }, // Order Type
        { width: 14 }, // Party Type
        { width: 16 }, // Payment Type
        { width: 16 }, // Order By
        { width: 16 }, // Contact By
        { width: 28 }, // Address
        { width: 12 }, // Status
        { width: 16 }, // Delivery Date
        { width: 16 }, // Total Amount
        { width: 18 }, // Created By
        { width: 16 }, // Created Date
        { width: 28 }, // Note
      ];

      // Show CancelledOn, ConfirmOn, SendPIOn columns only if requested in filter
      const showCancelledOn = !!(filter && 'cancelled_on' in filter);
      const showConfirmOn = !!(filter && 'confirm_on' in filter);
      const showSendPiOn = !!(filter && 'send_pi_on' in filter);

      // Build dynamic header
      const dynamicHeaders = [
        'S.No.',
        'Order Code',
        'Party Name',
        'Contact Number',
        'City',
        'State',
        'Order Type',
        'Party Type',
        'Payment Type',
        'Order By',
        'Contact By',
        'Address',
        'Status',
        'Delivery Date',
        'Total Amount',
        'Created By',
        'Created Date',
        'Note',
      ];
      if (showCancelledOn) dynamicHeaders.push('CancelledOn');
      if (showConfirmOn) dynamicHeaders.push('ConfirmOn');
      if (showSendPiOn) dynamicHeaders.push('SendPIOn');

      // Add header with title
      worksheet.mergeCells('A1:M1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = 'ALL ORDERS REPORT';
      titleCell.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' },
      };

      // Add export date
      worksheet.mergeCells('A2:M2');
      const dateCell = worksheet.getCell('A2');
      const exportDate = new Date().toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      dateCell.value = `Exported on: ${exportDate}`;
      dateCell.font = { bold: true, size: 12 };
      dateCell.alignment = { horizontal: 'center', vertical: 'middle' };
      dateCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE7E6E6' },
      };

      // Add empty row for spacing
      worksheet.addRow([]);

      // Add column headers (row 4)
      const headerRow = worksheet.addRow(dynamicHeaders);

      // Style header row
      headerRow.eachCell((cell) => {
        cell.font = { bold: true };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE0E0E0' },
        };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });

      // Add data rows
      orders.forEach((order, index) => {
        const nearestDeliveryDate =
          order.orders && order.orders.length > 0
            ? new Date(
                Math.min(
                  ...order.orders.map((o: any) =>
                    new Date(o.delivery_date).getTime()
                  )
                )
              )
            : null;

        const totalAmount =
          order.orders && order.orders.length > 0
            ? order.orders.reduce(
                (sum: number, o: any) => sum + (o.total_amount || 0),
                0
              )
            : 0;

        const firstOrderStatus =
          order.orders && order.orders.length > 0
            ? order.orders[0].status
            : 'N/A';

        const createdOn = order.createdAt;

        const rowData = [
          index + 1, // S.No.
          order.order_code || '-', // Order Code
          order.party_name || '-', // Party Name
          order.party_contact_number || '-', // Contact Number
          order.city || '-', // City
          order.state || '-', // State
          order.order_type || '-', // Order Type
          order.party_type || '-', // Party Type
          order.payment_type || '-', // Payment Type
          order.order_by || '-', // Order By
          order.contact_by || '-', // Contact By
          order.address || '-', // Address
          firstOrderStatus || '-', // Status
          nearestDeliveryDate,
          totalAmount,
          order.created_by || '-', // Created By
          createdOn,
          order.note || '-', // Note
        ];
        if (showCancelledOn) {
          rowData.push(
            ...order.orders.map((o: any) =>
              dayjs(o.cancelled_on).format('DD-MM-YYYY')
            )
          );
        }
        if (showConfirmOn) {
          rowData.push(
            ...order.orders.map((o: any) =>
              dayjs(o.confirm_on).format('DD-MM-YYYY')
            )
          );
        }
        if (showSendPiOn) {
          rowData.push(
            ...order.orders.map((o: any) =>
              dayjs(o.send_pi_on).format('DD-MM-YYYY')
            )
          );
        }

        const row = worksheet.addRow(rowData);

        // Style data rows
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          };
        });

        // Apply alternating row colors
        if (index % 2 === 0) {
          row.eachCell((cell) => {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF8F9FA' },
            };
          });
        }
      });

      // Generate unique filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `orders-export-${timestamp}.xlsx`;

      // ✅ ADD THIS ONE LINE - Create directory if it doesn't exist
      const exportsDir = path.join(process.cwd(), 'exports');
      fs.mkdirSync(exportsDir, { recursive: true });

      const filePath = path.join(process.cwd(), 'exports', fileName);

      // Write Excel file
      await workbook.xlsx.writeFile(filePath);

      logger.info('Excel file generated successfully', {
        fileName,
        total_orders: orders.length,
      });

      const downloadUrl = `${process.env.DOMAIN_URL}/static/exports/${fileName}`;

      // Set up file deletion after 1 hour
      setTimeout(
        () => {
          try {
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
              logger.info('Excel file deleted after timeout', { fileName });
            }
          } catch (error) {
            logger.error('Failed to delete Excel file', {
              fileName,
              error: error instanceof Error ? error.message : 'Unknown error',
            });
          }
        },
        10 * 60 * 1000
      ); // 10 minutes

      return {
        downloadUrl,
        fileName,
      };
    } catch (error) {
      logger.error('Failed to generate Excel file', {
        error: error instanceof Error ? error.message : 'Unknown error',
        filter,
      });
      throw new ApolloError(
        'Failed to generate Excel file',
        'EXCEL_GENERATION_FAILED',
        { error }
      );
    }
  }

  async getAllCities(filter: CityFilter): Promise<CityName[]> {
    try {
      const pipeline: any[] = [];

      // Unwind the orders array to work with individual orders
      pipeline.push({ $unwind: '$orders' });

      // Unwind the products array within orders to access product_id
      pipeline.push({ $unwind: '$orders.products' });

      // Build match conditions
      const matchConditions: Record<string, any> = {};

      // Filter by city search if provided
      if (filter?.search) {
        matchConditions.city = { $regex: filter.search, $options: 'i' };
      }

      // Filter by order status if provided
      if (filter?.status) {
        matchConditions['orders.status'] = {
          $regex: filter.status,
          $options: 'i',
        };
      }

      // Filter by product ID if provided
      if (filter?.productId) {
        matchConditions['orders.products.product_id'] = filter.productId;
      }

      // Add match stage if there are conditions
      if (Object.keys(matchConditions).length > 0) {
        pipeline.push({ $match: matchConditions });
      }

      // Group by city to get distinct cities
      pipeline.push({
        $group: {
          _id: '$city',
        },
      });

      // Sort cities alphabetically
      pipeline.push({
        $sort: { _id: 1 },
      });

      const result = await OrderModel.aggregate(pipeline);

      const uniqueCities = result
        .map((item) => item._id)
        .filter((city): city is string => Boolean(city && city.trim()));

      return uniqueCities.map((city) => ({
        city,
      }));
    } catch (error) {
      logger.error('Failed to retrieve cities', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new ApolloError(
        'Failed to retrieve cities',
        'CITIES_RETRIEVAL_FAILED',
        { error }
      );
    }
  }
}
