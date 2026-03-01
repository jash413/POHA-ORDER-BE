import { prop } from '@typegoose/typegoose';
import { Field, InputType, ObjectType } from 'type-graphql';

@ObjectType()
export class Permissions {
  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  viewDashboard: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  createOrder: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  viewAllOrders: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  proceedOrder: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  cancelOrder: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  pendingOrder: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  confirmOrder: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  viewAllParties: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  addParty: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  addProduct: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  viewAllProducts: boolean;

  @Field(() => Boolean, { nullable: true })
  @prop({ nullable: true, default: false })
  deleteProduct: boolean;
}

@InputType()
export class PermissionsInput {
  @Field(() => Boolean, { defaultValue: false })
  viewDashboard: boolean;

  @Field(() => Boolean, { defaultValue: false })
  createOrder: boolean;

  @Field(() => Boolean, { defaultValue: false })
  viewAllOrders: boolean;

  @Field(() => Boolean, { defaultValue: false })
  proceedOrder: boolean;

  @Field(() => Boolean, { defaultValue: false })
  cancelOrder: boolean;

  @Field(() => Boolean, { defaultValue: false })
  pendingOrder: boolean;

  @Field(() => Boolean, { defaultValue: false })
  confirmOrder: boolean;

  @Field(() => Boolean, { defaultValue: false })
  viewAllParties: boolean;

  @Field(() => Boolean, { defaultValue: false })
  addParty: boolean;

  @Field(() => Boolean, { defaultValue: false })
  addProduct: boolean;

  @Field(() => Boolean, { defaultValue: false })
  viewAllProducts: boolean;

  @Field(() => Boolean, { defaultValue: false })
  deleteProduct: boolean;
}
