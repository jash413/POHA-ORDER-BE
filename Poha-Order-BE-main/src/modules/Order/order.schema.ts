import { getModelForClass, modelOptions, prop } from '@typegoose/typegoose';
import { IsMongoId } from 'class-validator';
import mongoose, { Types } from 'mongoose';
import { Field, ID, InputType, ObjectType } from 'type-graphql';
import {
  BhartiType,
  OrderBy,
  OrderStatus,
  OrderType,
  PartyType,
  PaymentType,
  PricePer,
  TransportType,
} from '../../constants';
import { PaginationInfo } from '../../utils/pagination';

@ObjectType()
class Labour {
  @Field(() => Number)
  @prop({ required: true })
  per_bag: number;

  @Field(() => Number)
  @prop({ required: true })
  total_price: number;
}

@ObjectType()
class Transport {
  @Field(() => String)
  @prop({ required: true })
  type: TransportType;

  @Field(() => Number)
  @prop({ required: true })
  price: number;

  @Field(() => String)
  @prop({ required: true })
  price_per: PricePer;

  @Field(() => Number)
  @prop({ required: true })
  total_price: number;
}

@ObjectType('ProductType')
class Product {
  @Field(() => String)
  @prop({ required: true })
  product_name: string;

  @Field(() => ID)
  @prop({ required: true })
  product_id: string;

  @Field(() => Number)
  @prop({ required: true })
  bags: number;

  @Field(() => Number)
  @prop({ required: true })
  bharti_type: BhartiType;

  @Field(() => Number)
  @prop({ required: true })
  weight: number;

  @Field(() => Number)
  @prop({ required: true })
  price_per: number;

  @Field(() => Number)
  @prop({ required: true })
  price: number;

  @Field(() => Number)
  @prop({ required: true })
  total_price: number;

  @Field(() => Number)
  @prop({ required: true })
  discount_percentage: number;

  @Field(() => Number)
  @prop({ required: true })
  discount_value: number;

  @Field(() => Number)
  @prop({ required: true })
  total_amount: number;
}

@ObjectType()
class OrderDetails {
  @Field(() => ID)
  @prop({ type: () => mongoose.Types.ObjectId, auto: true })
  _id: string;

  @Field(() => [Product])
  @prop({ required: true })
  products: Product[];

  @Field(() => Date)
  @prop({ required: true })
  delivery_date: Date;

  @Field(() => Number)
  @prop({ required: true })
  sub_total: number;

  @Field(() => Labour)
  @prop({ required: true })
  labour: Labour;

  @Field(() => Transport)
  @prop({ required: true })
  transport: Transport;

  @Field(() => Number)
  @prop({ required: true })
  total_amount: number;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  status: OrderStatus;

  @Field(() => Date, { nullable: true })
  @prop({ nullable: true })
  send_pi_on: Date;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  send_pi_by: string;

  @Field(() => Date, { nullable: true })
  @prop({ nullable: true })
  confirm_on: Date;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  confirm_by: string;

  @Field(() => Date, { nullable: true })
  @prop({ nullable: true })
  cancelled_on: Date;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  updated_by: string;

  @Field(() => Date, { nullable: true })
  @prop({ nullable: true })
  updated_on: Date;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  cancelled_by: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  cancelled_note: string;
}

@modelOptions({
  schemaOptions: {
    timestamps: true,
  },
})
@ObjectType()
export class Order {
  @Field(() => ID, { name: 'id' })
  @prop({ type: () => mongoose.Types.ObjectId, auto: true })
  _id: string;

  @Field(() => String)
  @prop({ required: true })
  order_code: string;

  @Field(() => Date, { nullable: true })
  createdAt: Date;

  @Field(() => String)
  @prop({ required: true })
  created_by: string;

  @Field(() => String)
  @prop({ required: true })
  city: string;

  @Field(() => String)
  @prop({ required: true })
  state: string;

  @Field(() => String)
  @prop({ required: true })
  party_name: string;

  @Field(() => Number, { nullable: true })
  @prop({ nullable: true })
  party_contact_number: number;

  @Field(() => ID)
  @prop({ required: true })
  party_id: string;

  @Field(() => String)
  @prop({ required: true })
  party_type: PartyType;

  @Field(() => String)
  @prop({ required: true })
  payment_type: PaymentType;

  @Field(() => String)
  @prop({ required: true })
  order_type: OrderType;

  @Field(() => String)
  @prop({ required: true })
  order_by: OrderBy;

  @Field(() => String)
  @prop({ required: true })
  contact_by: string;

  @Field(() => String)
  @prop({ required: true })
  address: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  note: string;

  @Field(() => [OrderDetails])
  @prop({ required: true })
  orders: OrderDetails[];
}
export const OrderModel = getModelForClass(Order);

@InputType('LabourInputType')
class LabourInput {
  @Field(() => Number)
  per_bag: number;

  @Field(() => Number)
  total_price: number;
}

@InputType('TransportInputType')
class TransportInput {
  @Field(() => String)
  type: string;

  @Field(() => Number)
  price: number;

  @Field(() => String)
  price_per: string;

  @Field(() => Number)
  total_price: number;
}

@InputType('ProductInputType')
export class ProductInput {
  @Field(() => String)
  product_name: string;

  @Field(() => ID)
  product_id: string;

  @Field(() => Number)
  bags: number;

  @Field(() => Number)
  bharti_type: BhartiType;

  @Field(() => Number)
  weight: number;

  @Field(() => Number)
  price_per: number;

  @Field(() => Number)
  price: number;

  @Field(() => Number)
  total_price: number;

  @Field(() => Number)
  discount_percentage: number;

  @Field(() => Number)
  discount_value: number;

  @Field(() => Number)
  total_amount: number;
}
@InputType('OrderDetailsInputType')
export class OrderDetailsInput {
  @Field(() => ID, { nullable: true })
  _id?: Types.ObjectId;

  @Field(() => [ProductInput])
  products: ProductInput[];

  @Field(() => Date)
  delivery_date: Date;

  @Field(() => Number)
  sub_total: number;

  @Field(() => LabourInput)
  labour: LabourInput;

  @Field(() => TransportInput)
  transport: TransportInput;

  @Field(() => Number)
  total_amount: number;

  @Field(() => String, { nullable: true })
  status?: OrderStatus;
}

// CreateOrder Input Type
@InputType('CreateEditOrderInputType')
export class CreateEditOrderInput {
  @Field(() => String, { nullable: true })
  orderCode?: string;

  @Field(() => String)
  city: string;

  @Field(() => String)
  state: string;

  @Field(() => String)
  party_name: string;

  @Field(() => ID)
  party_id: string;

  @Field(() => String)
  payment_type: PaymentType;

  @Field(() => String)
  order_by: OrderBy;

  @Field(() => String)
  contact_by: string;

  @Field(() => String)
  address: string;

  @Field(() => String, { nullable: true })
  note: string;

  @Field(() => [OrderDetailsInput])
  orders: OrderDetailsInput[];
}

@InputType('UpdateOrderStatusInputType')
export class UpdateOrderStatusInput {
  @Field(() => String)
  orderCode: string;

  @Field(() => String)
  status: OrderStatus;

  @Field(() => String, { nullable: true })
  note?: string;

  @Field(() => String)
  orderId: string;
}

// Order Listing

@ObjectType()
export class orderListing {
  @Field(() => ID, { name: 'id' })
  @prop({ type: () => mongoose.Types.ObjectId, auto: true })
  _id: string;

  @Field(() => String)
  @prop({ required: true })
  order_code: string;

  @Field(() => String)
  @prop({ required: true })
  city: string;

  @Field(() => String)
  @prop({ required: true })
  state: string;

  @Field(() => String)
  @prop({ required: true })
  party_name: string;

  @Field(() => String)
  @prop({ required: true })
  contact_by: string;

  @Field(() => String)
  address: string;

  @Field(() => String)
  note: string;

  @Field(() => Number, { nullable: true })
  @prop({ nullable: true })
  party_contact_number: number;

  @Field(() => String)
  @prop({ required: true })
  order_by: OrderBy;

  @Field(() => String)
  @prop({ required: true })
  order_type: OrderType;

  @Field(() => Date)
  @prop({ required: true })
  delivery_date: Date;

  @Field(() => String)
  @prop({ required: true })
  remaining_days: string;

  @Field(() => String)
  @prop({ required: true })
  transport_type: string;

  @Field(() => String)
  @prop({ required: true })
  party_type: PartyType;

  @Field(() => String)
  @prop({ required: true })
  payment_type: PaymentType;

  @Field(() => Date)
  @prop({ required: true })
  created_on: Date;

  @Field(() => String)
  @prop({ required: true })
  created_by: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  status: string;

  @Field(() => Date, { nullable: true })
  @prop({ nullable: true })
  send_pi_on: Date;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  send_pi_by: string;

  @Field(() => Date, { nullable: true })
  @prop({ nullable: true })
  confirm_on: Date;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  confirm_by: string;

  @Field(() => Date, { nullable: true })
  @prop({ nullable: true })
  cancelled_on: Date;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  cancelled_by: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  cancelled_note: string;
}

@ObjectType()
export class PaginatedOrder {
  @Field(() => [orderListing])
  items: orderListing[];
  @Field(() => PaginationInfo)
  paginationInfo: PaginationInfo;
}

@InputType()
export class OrderFilter {
  @Field(() => String, { nullable: true })
  search?: string;

  @Field(() => [String], { nullable: true })
  status?: OrderStatus[];

  @Field(() => [String], { nullable: true })
  orderBy?: OrderBy[];

  @Field(() => [String], { nullable: true })
  city?: string[];

  @Field(() => String, { nullable: true })
  selectedCity?: string;

  @Field(() => [String], { nullable: true })
  orderType?: OrderType[];

  @Field(() => [String], { nullable: true })
  transportType?: Transport[];

  @Field(() => [String], { nullable: true })
  paymentType?: PaymentType[];

  @Field(() => [String], { nullable: true })
  partyType?: PaymentType[];

  @Field(() => Date, { nullable: true })
  startDate?: Date;

  @Field(() => Date, { nullable: true })
  endDate?: Date;

  @Field(() => String, { nullable: true })
  partyId?: string;

  @Field(() => Number, { nullable: true })
  sortByDeliveryDate?: number;

  @Field(() => Number, { nullable: true })
  sortByCreatedOn?: number;

  @Field(() => Number, { nullable: true })
  cancelled_on?: number;

  @Field(() => Number, { nullable: true })
  confirm_on?: number;

  @Field(() => Number, { nullable: true })
  send_pi_on?: number;
}

@ObjectType()
export class SendPiResponse {
  @Field(() => Boolean)
  status: boolean;

  @Field(() => String)
  url: string;
}

@ObjectType()
export class weeklyOrderData {
  @Field(() => Number)
  week: number;

  @Field(() => Number)
  total_orders: number;

  @Field(() => Number)
  confirmed_orders: number;

  @Field(() => Number)
  cancelled_orders: number;

  @Field(() => Number)
  pending_orders: number;

  @Field(() => Number)
  proceed_orders: number;
}

@InputType('weeklyOrderDataInputType')
export class weeklyOrderDataInput {
  @Field(() => Date)
  query_month: Date;
}

@InputType()
export class OrderByCodeInput {
  @Field(() => String)
  orderCode: string;

  @Field(() => String, { nullable: true })
  status: string;
}

@ObjectType()
class ProductSummary {
  @Field(() => String)
  product_name: string;

  @Field(() => Number)
  total_product_weight: number;
}

@ObjectType()
export class TopSellingProduct {
  @Field(() => [ProductSummary])
  products: ProductSummary[];

  @Field(() => Number)
  total_weight: number;
}

@InputType('topsellingProductInputType')
export class TopsellingProductInputType {
  @Field(() => String)
  basis: 'daily' | 'monthly' | 'yearly';

  @Field(() => Date)
  date: Date;
}

@ObjectType()
export class SalesPersonList {
  @Field(() => String)
  sales_person_name: string;

  @Field(() => Number)
  total_no_of_orders: number;

  @Field(() => Number)
  total_amount: number;
}

@InputType('SalesPersonListInputType')
export class SalesPersonListInput {
  @Field(() => String, { nullable: true })
  name?: string;

  @Field(() => String, { nullable: true })
  startDate?: string;

  @Field(() => String, { nullable: true })
  endDate?: string;

  @Field(() => Number, { nullable: true })
  sortByTotalOrders?: number;

  @Field(() => Number, { nullable: true })
  sortByTotalAmount?: number;
}

@ObjectType()
export class PaginatedSelsPersonList {
  @Field(() => [SalesPersonList])
  items: SalesPersonList[];

  @Field(() => PaginationInfo)
  paginationInfo: PaginationInfo;
}

@ObjectType()
export class TopBuyer {
  @Field(() => String)
  party_name: string;

  @Field(() => Number)
  party_contact_number: number;

  @Field(() => String)
  address: string;

  @Field(() => String)
  city: string;

  @Field(() => String)
  state: string;

  @Field(() => Number)
  pincode: number;

  @Field(() => String)
  contact_person_to: string;

  @Field(() => Number)
  total_no_of_orders: number;

  @Field(() => Number)
  total_amount: number;
}

@ObjectType()
export class PaginateTopBuyersList {
  @Field(() => [TopBuyer])
  items: TopBuyer[];

  @Field(() => PaginationInfo)
  paginationInfo: PaginationInfo;
}

@InputType()
export class PiDetailsInput {
  @Field(() => ID)
  @IsMongoId()
  orderId: string;
}

@ObjectType()
export class OrderExcelResponse {
  @Field(() => String)
  downloadUrl: string;

  @Field(() => String)
  fileName: string;

  @Field(() => String)
  message: string;
}

@ObjectType()
export class PendingProductList {
  @Field(() => String)
  product_id: string;

  @Field(() => String)
  hsn_code: string;

  @Field(() => String)
  product_name: string;

  @Field(() => Number)
  total_bharti: number;

  @Field(() => String)
  total_weight: string;
}

@ObjectType()
export class PaginatePendingProductsList {
  @Field(() => [PendingProductList])
  items: PendingProductList[];

  @Field(() => PaginationInfo)
  paginationInfo: PaginationInfo;
}

@InputType('pendingProductInputType')
export class PendingProductInputType {
  @Field(() => String, { nullable: true })
  product_name?: string;

  @Field(() => String, { nullable: true })
  hsn_code?: string;
}

@InputType()
export class ViewPendingProductOrdersInput {
  @Field(() => ID)
  @IsMongoId()
  productId: string;
}

@InputType()
export class PendingProductOrdersFilter {
  @Field(() => String, { nullable: true })
  search?: string;

  @Field(() => String, { nullable: true })
  city?: string;
}

@ObjectType()
export class PendingOrderDetails {
  @Field(() => String)
  _id: string;

  @Field(() => String)
  order_code: string;

  @Field(() => String)
  city: string;

  @Field(() => String)
  party_name: string;

  @Field(() => String)
  status?: OrderStatus;

  @Field(() => Date)
  delivery_date: Date;

  @Field(() => String)
  remaining_days: string;

  @Field(() => String)
  product_id: string;

  @Field(() => String)
  product_name: string;

  @Field(() => Number)
  bags: number;
}

@ObjectType()
export class viewPendingProductOrders {
  @Field(() => [PendingOrderDetails])
  items: PendingOrderDetails[];

  @Field(() => PaginationInfo)
  paginationInfo: PaginationInfo;
}

@ObjectType()
export class CityName {
  @Field(() => String)
  city: string;
}

@InputType()
export class CityFilter {
  @Field(() => String, { nullable: true })
  search?: string;

  @Field(() => String, { nullable: true })
  status?: string;

  @Field(() => String, { nullable: true })
  productId?: string;
}
