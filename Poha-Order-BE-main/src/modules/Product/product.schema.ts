import {
  getModelForClass,
  modelOptions,
  prop,
  Ref,
} from '@typegoose/typegoose';
import { IsMongoId } from 'class-validator';
import mongoose from 'mongoose';
import { Field, ID, InputType, ObjectType } from 'type-graphql';
import { BhartiType } from '../../constants';
import { PaginationInfo } from '../../utils/pagination';
import { User } from '../User/user.schema';

@modelOptions({
  schemaOptions: {
    timestamps: true,
  },
})
@ObjectType()
export class Product {
  @Field(() => ID, { name: 'id' })
  @prop({ type: () => mongoose.Types.ObjectId, auto: true })
  _id: string;

  @Field(() => User)
  @prop({ ref: () => User, required: true })
  user_id: Ref<User>;

  @Field(() => String)
  @prop({ required: true })
  product_code: string;

  @Field(() => String)
  @prop({ required: true })
  name: string;

  @Field(() => Number)
  @prop({ required: true })
  bharti_type: BhartiType;

  @Field(() => String)
  @prop({ required: true })
  gst_commodity: string;

  @Field(() => String)
  @prop({ required: true })
  hsn_code: string;

  @Field(() => Number)
  @prop({ required: true })
  slab_rate: number;

  @Field(() => String)
  @prop({ required: true })
  created_by: string;

  @Field(() => Date)
  createdAt: Date;
}

export const ProductModel = getModelForClass(Product);

@InputType()
export class CreateProductInput {
  @Field(() => String)
  name: string;

  @Field(() => Number)
  bharti_type: number;

  @Field(() => String)
  gst_commodity: string;

  @Field(() => String)
  hsn_code: string;

  @Field(() => Number)
  slab_rate: number;
}

@ObjectType()
export class ProductExcelResponse {
  @Field(() => String)
  downloadUrl: string;

  @Field(() => String)
  fileName: string;

  @Field(() => String)
  message: string;
}

@ObjectType()
export class ProductsList {
  @Field(() => [Product])
  items: Product[];

  @Field(() => PaginationInfo)
  paginationInfo: PaginationInfo;
}

@InputType()
export class ProductSearch {
  @Field(() => String, { nullable: true })
  search?: string;
}

@ObjectType()
export class DeleteProductResponse {
  @Field(() => Boolean)
  success: boolean;

  @Field(() => String)
  message: string;
}

@InputType()
export class DeleteProductInput {
  @Field(() => ID)
  @IsMongoId()
  id: string;
}
