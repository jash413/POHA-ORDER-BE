import { getModelForClass, modelOptions, prop } from '@typegoose/typegoose';
import { Field, ObjectType } from 'type-graphql';

@modelOptions({
  schemaOptions: {
    timestamps: true,
  },
})
@ObjectType()
export class Otp {
  @Field(() => Number)
  @prop()
  resetCode: number;

  @Field(() => Date)
  @prop()
  resetCodeExpiry: Date;

  @Field(() => Date)
  @prop()
  startsAt: Date;

  @Field(() => String)
  @prop()
  email: string;

  @Field(() => Number)
  @prop({ default: 0 })
  resendAttempts: number;
}

export const OtpModel = getModelForClass(Otp);
