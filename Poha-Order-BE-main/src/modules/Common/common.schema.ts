import { getModelForClass, prop } from '@typegoose/typegoose';
import { Field, ObjectType } from 'type-graphql';

@ObjectType()
export class AssignedIdObj {
  @Field(() => Date)
  @prop({ required: true })
  assignedOn: Date;

  @Field(() => String)
  @prop({ required: true })
  assigned_id: string;
}
@ObjectType()
export class Commons {
  @Field(() => [AssignedIdObj])
  @prop({ required: true })
  assigned_ids: [AssignedIdObj];
}

@ObjectType()
export class getUploadUriResponse {
  @Field(() => String)
  key: string;

  @Field(() => String)
  uploadURL: string;
}

export const CommonsModel = getModelForClass(Commons);
