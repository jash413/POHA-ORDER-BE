import { getModelForClass, modelOptions, prop } from '@typegoose/typegoose';
import mongoose from 'mongoose';
import { Field, ID, ObjectType } from 'type-graphql';
import { ActionTypeValues } from '../../type/history_action';

@ObjectType()
@modelOptions({
  schemaOptions: {
    timestamps: true,
  },
})
export class History {
  @Field(() => ID, { name: 'id' })
  @prop({ type: () => mongoose.Types.ObjectId, auto: true })
  _id: string;

  @Field(() => String)
  @prop()
  userId: string;

  @Field(() => String)
  @prop()
  action_by: string;

  @Field(() => String)
  @prop()
  action_type: ActionTypeValues;

  @Field(() => Date)
  @prop()
  updatedAt: Date;

  @Field(() => String, { nullable: true })
  @prop()
  first_name?: string;

  @Field(() => String, { nullable: true })
  @prop()
  last_name?: string;

  @Field(() => String, { nullable: true })
  @prop()
  email?: string;

  @Field(() => Number, { nullable: true })
  @prop()
  contact_number?: number;

  @Field(() => String, { nullable: true })
  @prop()
  address?: string;
}

export const USerHistoryModel = getModelForClass(History);
