import {
  getModelForClass,
  modelOptions,
  pre,
  prop,
} from '@typegoose/typegoose';
import bcrypt from 'bcrypt';
import { IsEmail, MaxLength, MinLength } from 'class-validator';
import mongoose from 'mongoose';
import { Field, ID, InputType, ObjectType } from 'type-graphql';
import { PaginationInfo } from '../../utils/pagination';
import { Permissions, PermissionsInput } from './permission.schema';

// User model class
@modelOptions({
  schemaOptions: {
    timestamps: true,
  },
})
@ObjectType()
export class User {
  @Field(() => ID, { name: 'id' })
  @prop({ type: () => mongoose.Types.ObjectId, auto: true })
  _id: string;

  @Field(() => String)
  @prop({ required: true, unique: true })
  user_code: string;

  @Field(() => String)
  @prop({ required: true })
  first_name: string;

  @Field(() => String)
  @prop({ required: true })
  last_name: string;

  @Field(() => Number)
  @prop({ required: true, unique: true })
  contact_number: number;

  @Field(() => String)
  @prop({ required: true, unique: true })
  @IsEmail()
  email: string;

  @Field(() => String)
  @prop()
  password: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  role: string;

  @Field(() => String, { nullable: true })
  @prop({ nullable: true })
  address: string;

  @Field(() => String)
  @prop()
  createdBy: string;

  @Field(() => Date)
  @prop()
  createdAt: Date;

  @Field(() => Date)
  @prop()
  updatedAt: Date;

  @Field(() => String)
  @prop({ default: '' })
  updatedBy: string;

  @Field(() => String)
  @prop({ default: '' })
  deActivatedBy: string;

  @Field(() => Date, { nullable: true })
  @prop({ default: null })
  deActivatedAt: Date;

  @Field(() => String)
  @prop({ default: '' })
  deactivation_note: string;

  @Field(() => String)
  @prop({ required: true, default: 'active' })
  status: string;

  @Field(() => Permissions, { nullable: false })
  @prop({ type: () => Permissions, default: {} })
  permissions: Permissions;

  @Field()
  @prop()
  token: string;
}
export const UserModel = getModelForClass(User);
// Pre-save hook to hash the password before saving
@pre<User>('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
})
// Input type for creating a new user
@InputType()
export class RegisterUserInput {
  @Field()
  first_name: string;

  @Field()
  last_name: string;

  @Field()
  contact_number: number;

  @IsEmail()
  @Field()
  email: string;

  @MinLength(6, {
    message: 'password must be at least 6 characters long',
  })
  @MaxLength(50, {
    message: 'password must not be longer than 50 characters',
  })
  @Field()
  password: string;

  @Field({ nullable: true })
  address: string;

  @Field({ nullable: true })
  role?: string;
}

// Input type for logging in a user
@InputType()
export class LoginInput {
  @Field(() => String)
  email: string;

  @Field(() => String)
  password: string;
}

@ObjectType()
export class StandardResponse {
  @Field(() => Boolean)
  status: boolean;

  @Field(() => String)
  message: string;
}

@ObjectType()
export class SendOtpResponse extends StandardResponse {
  @Field(() => String, { defaultValue: null })
  token?: string;
}

@InputType()
export class OtpInput {
  @Field(() => String)
  email: string;
}

@InputType()
export class ConfrimCodeInput {
  @Field(() => Number)
  resetCode: number;

  @Field(() => String)
  email: string;
}

@InputType()
export class AdminResetPasswordInput {
  @Field(() => String)
  email: string;

  @Field(() => String)
  newPassword: string;

  @Field(() => String)
  token: string;
}

@ObjectType()
export class UserList {
  @Field(() => [User])
  items: User[];

  @Field(() => PaginationInfo)
  paginationInfo: PaginationInfo;
}

@InputType()
export class UserSearch {
  @Field(() => String, { nullable: true })
  search?: string;

  @Field(() => String, { nullable: true })
  status?: string;

  @Field(() => Number, { nullable: true })
  createdOn?: number;
}

@InputType()
export class UpdateuserInput {
  @Field()
  id: string;

  @Field()
  first_name: string;

  @Field()
  last_name: string;

  @Field()
  contact_number: number;

  @IsEmail()
  @Field()
  email: string;

  @Field()
  address: string;
}

@InputType()
export class DeactiveUserInput {
  @Field(() => String)
  _id: string;

  @Field(() => String)
  deactivation_note: string;
}

@InputType()
export class ResetPasswordInput {
  @Field(() => String)
  _id: string;

  @Field(() => String)
  new_password: string;
}

@InputType()
export class UpdatePermissionsInput {
  @Field(() => ID)
  userId: string;

  @Field(() => PermissionsInput)
  permissions: PermissionsInput;
}
