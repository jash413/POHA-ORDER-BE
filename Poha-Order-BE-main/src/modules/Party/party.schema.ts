import {
  getModelForClass,
  modelOptions,
  prop,
  Ref,
} from '@typegoose/typegoose';
import { IsMongoId } from 'class-validator';
import mongoose from 'mongoose';
import { Field, ID, InputType, ObjectType } from 'type-graphql';
import { PaymentType } from '../../constants';
import { PaginationInfo } from '../../utils/pagination';
import { User } from '../User/user.schema';

@modelOptions({
  schemaOptions: {
    timestamps: true,
  },
})
@ObjectType()
export class Party {
  @Field(() => ID, { name: 'id' })
  @prop({ type: () => mongoose.Types.ObjectId, auto: true })
  _id: string;

  @Field(() => User)
  @prop({ ref: () => User })
  user_id: Ref<User>;

  @Field(() => String)
  @prop({ unique: true, required: true })
  party_code: string;

  @Field(() => String)
  @prop({ required: true })
  party_name: string;

  @Field(() => Number)
  @prop({ required: true })
  party_contact_number: number;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  contact_person_name: string;

  @Field(() => Number, { nullable: true })
  @prop({ nullable: true })
  contact_person_contact_number: number;

  @Field(() => String)
  @prop({ required: true })
  payment_type: PaymentType;

  @Field(() => String)
  @prop({ required: true })
  address: string;

  @Field(() => Number)
  @prop({ required: true })
  pincode: number;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  city: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  state: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  tax_category: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  gst_number: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  udyam_number: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  pan_number: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  payment_condition: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  note: string;
}

@ObjectType()
export class PartyExcelResponse {
  @Field(() => String)
  downloadUrl: string;

  @Field(() => String)
  fileName: string;

  @Field(() => String)
  message: string;
}

export const PartyModel = getModelForClass(Party);

@InputType()
export class AddEditPartyInput {
  @Field(() => ID, { nullable: true })
  @IsMongoId()
  id?: string;

  @Field(() => String)
  party_name: string;

  @Field(() => Number)
  party_contact_number: number;

  @Field(() => String, { nullable: true })
  contact_person_name: string;

  @Field(() => Number, { nullable: true })
  contact_person_contact_number: number;

  @Field(() => String)
  payment_type: PaymentType;

  @Field(() => String)
  address: string;

  @Field(() => Number)
  pincode: number;

  @Field(() => String, { nullable: true })
  city: string;

  @Field(() => String, { nullable: true })
  state: string;

  @Field(() => String, { nullable: true })
  tax_category: string;

  @Field(() => String, { nullable: true })
  gst_number: string;

  @Field(() => String, { nullable: true })
  udyam_number: string;

  @Field(() => String, { nullable: true })
  pan_number: string;

  @Field(() => String, { nullable: true })
  payment_condition: string;

  @Field(() => String, { nullable: true })
  note: string;
}

@ObjectType()
export class PaginatedParty {
  @Field(() => [Party])
  items: Party[];

  @Field(() => PaginationInfo)
  paginationInfo: PaginationInfo;
}

@InputType()
export class PartyFilter {
  @Field(() => String, { nullable: true })
  search?: string;
}
