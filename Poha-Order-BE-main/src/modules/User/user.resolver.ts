import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql';
import { ROLES } from '../../constants';
import Context from '../../type/context';
import {
  AdminResetPasswordInput,
  ConfrimCodeInput,
  DeactiveUserInput,
  LoginInput,
  OtpInput,
  RegisterUserInput,
  ResetPasswordInput,
  SendOtpResponse,
  StandardResponse,
  UpdatePermissionsInput,
  UpdateuserInput,
  User,
  UserList,
  UserSearch,
} from '../User/user.schema';
import UserService from '../User/user.service';
import { Permissions } from './permission.schema';

@Resolver()
export default class UserResolver {
  constructor(private userService: UserService) {
    this.userService = new UserService();
  }

  @Authorized([ROLES.ADMIN])
  @Mutation(() => User)
  createUser(@Arg('input') input: RegisterUserInput, @Ctx() ctx: Context) {
    return this.userService.createUser(input, ctx);
  }
  @Mutation(() => User)
  signUp(@Arg('input') input: RegisterUserInput) {
    return this.userService.signUpUser(input);
  }

  @Mutation(() => User)
  login(@Arg('input') input: LoginInput) {
    return this.userService.login(input);
  }

  @Mutation(() => StandardResponse)
  async sendResetCode(@Arg('input') input: OtpInput) {
    return this.userService.sendResetCode(input);
  }

  @Mutation(() => SendOtpResponse)
  async confrimCode(@Arg('input') input: ConfrimCodeInput) {
    return this.userService.confrimCode(input);
  }
  @Mutation(() => StandardResponse)
  async adminresetPassword(@Arg('input') input: AdminResetPasswordInput) {
    return this.userService.adminresetPassword(input);
  }

  @Query(() => UserList)
  async allUsers(
    @Arg('page', () => Number, { nullable: true })
    page: number,
    @Arg('perPage', () => Number, { nullable: true })
    perPage: number,
    @Arg('filter', () => UserSearch, { nullable: true })
    serach?: UserSearch
  ) {
    return this.userService.allUsers(page, perPage, serach);
  }

  @Query(() => User)
  async user(@Arg('id') id: string) {
    return this.userService.user(id);
  }

  @Authorized([ROLES.ADMIN])
  @Mutation(() => User)
  async updateUserInfo(
    @Arg('input') input: UpdateuserInput,
    @Ctx() ctx: Context
  ) {
    return this.userService.updateUserInfo(input, ctx);
  }

  @Authorized([ROLES.ADMIN])
  @Mutation(() => StandardResponse)
  async deactiveUser(
    @Arg('input') input: DeactiveUserInput,
    @Ctx() context: Context
  ) {
    return this.userService.deactiveUser(input, context);
  }

  @Authorized([ROLES.ADMIN])
  @Mutation(() => StandardResponse)
  async resetPassword(@Arg('input') input: ResetPasswordInput) {
    return this.userService.resetPassword(input);
  }
  @Authorized([ROLES.ADMIN])
  @Mutation(() => StandardResponse)
  async updateUserPermissions(@Arg('input') input: UpdatePermissionsInput) {
    return this.userService.updateUserPermissions(input);
  }
  @Authorized([ROLES.ADMIN])
  @Query(() => Permissions)
  async listPermissions(@Arg('id') id: string) {
    return this.userService.listPermissions(id);
  }
}
