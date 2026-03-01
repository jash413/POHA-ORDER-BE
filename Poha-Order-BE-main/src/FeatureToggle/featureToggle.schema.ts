import { getModelForClass, prop } from '@typegoose/typegoose';
import { Field, InputType, ObjectType } from 'type-graphql';

@ObjectType()
export class FeatureToggle {
  @Field(() => Boolean)
  @prop({ default: false })
  isEnabled: boolean;
}

export const FeatureToggleModel = getModelForClass(FeatureToggle);

@InputType()
export class FeatureToggleInput {
  @Field(() => Boolean)
  isEnabled: boolean;
}
