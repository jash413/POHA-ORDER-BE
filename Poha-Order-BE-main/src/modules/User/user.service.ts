import { ApolloError } from 'apollo-server-errors';
import bcrypt from 'bcrypt';
import dayjs from 'dayjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { logger } from '../../logger';
import Context from '../../type/context';
import { ActionType } from '../../type/history_action';
import { getChangedFields } from '../../utils/find_difference_between_object';
import { getPasswordResetTemplate } from '../../utils/getPasswordResetTemplate';
import { generateNewId } from '../../utils/idGenerator';
import { generateToken } from '../../utils/jwt';
import paginate from '../../utils/pagination';
import { OtpModel } from '../otp.schema';
import { USerHistoryModel } from './history.schema';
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
  UserModel,
  UserSearch,
} from './user.schema';

class UserService {
  //for create user
  async createUser(input: RegisterUserInput, ctx: Context) {
    try {
      const { user } = ctx;
      logger.info('Creating new user', {
        created_by: `${user.first_name} ${user.last_name}`,
        new_user_email: input.email.toLowerCase(),
        new_user_name: `${input.first_name} ${input.last_name}`,
      });

      const lastUser = await UserModel.findOne({}).sort({ createdAt: -1 });
      const lastUserCode = lastUser ? lastUser.user_code : 'U00000';

      const newUserCode = generateNewId(lastUserCode);

      const isExists = await UserModel.exists({
        email: input.email.toLowerCase(),
      });

      if (input.contact_number) {
        const isNumberExists = await UserModel.exists({
          contact_number: input.contact_number,
        });
        if (isNumberExists) {
          throw new ApolloError('Number is already exists', 'NUMBER_EXISTS');
        }
      }

      if (isExists) {
        throw new ApolloError('User already exists', 'EMAIL_EXISTS');
      }
      const email = input.email.toLowerCase();
      // Hash the password before saving
      const hashedPassword = await bcrypt.hash(input.password, 10);

      // Create a new user  with the hashed password
      const createdUser = new UserModel({
        ...input,
        email,
        user_code: newUserCode,
        createdBy: `${user.first_name} ${user.last_name}`,
        password: hashedPassword,
      });

      await createdUser.save();

      const token = generateToken(createdUser._id);

      return { ...createdUser.toJSON(), token };
    } catch (error) {
      throw new ApolloError('Failed to create user', 'USER_CREATION_FAILED', {
        error,
      });
    }
  }

  async signUpUser(input: RegisterUserInput) {
    try {
      const lastUser = await UserModel.findOne({}).sort({ createdAt: -1 });
      const lastUserCode = lastUser ? lastUser.user_code : 'U00000';

      const newUserCode = generateNewId(lastUserCode);

      const isExists = await UserModel.exists({
        email: input.email.toLowerCase(),
      });

      if (isExists) {
        throw new ApolloError('User already exists', 'EMAIL_EXISTS');
      }
      const email = input.email.toLowerCase();
      // Hash the password before saving
      const hashedPassword = await bcrypt.hash(input.password, 10);

      // Create a new user  with the hashed password
      const createdUser = new UserModel({
        ...input,
        email,
        user_code: newUserCode,

        password: hashedPassword,
      });

      await createdUser.save();

      const token = generateToken(createdUser._id);

      return { ...createdUser.toJSON(), token };
    } catch (error) {
      throw new ApolloError('Failed to create user', 'USER_CREATION_FAILED', {
        error,
      });
    }
  }

  //for login

  async login(input: LoginInput) {
    logger.info('User login attempt', {
      email: input.email.toLowerCase(),
    });

    const user = await UserModel.findOne({ email: input.email.toLowerCase() });

    if (!user) {
      logger.warn('Login failed - User not found', {
        email: input.email.toLowerCase(),
      });
      throw new ApolloError('User not found', 'USER_NOT_FOUND');
    }
    const passwordIsValid = await bcrypt.compare(input.password, user.password);

    if (!passwordIsValid) {
      throw new ApolloError('Invalid password', 'INVALID_PASSWORD');
    }

    const token = generateToken(user._id);
    const userWithoutPassword = user.toJSON();
    // @ts-ignore
    delete userWithoutPassword.password;

    logger.info('User logged in successfully', {
      user_code: user.user_code,
      email: user.email,
      user_name: `${user.first_name} ${user.last_name}`,
    });

    return { ...userWithoutPassword, token };
  }

  //to send password reset code

  async sendResetCode(input: OtpInput): Promise<StandardResponse> {
    try {
      const user = await UserModel.findOne({
        email: input.email.toLowerCase(),
      });
      if (!user) {
        throw new Error('User not found');
      }

      const currentTime = Date.now();

      const otpRecord = await OtpModel.findOne({
        email: input.email.toLowerCase(),
      });
      if (otpRecord) {
        const timeDifference = currentTime - otpRecord.startsAt.getTime();

        if (timeDifference < 60 * 1000) {
          throw new Error('Please wait for 1 min before resending the code.');
        }
      }

      const resetCode = Math.floor(100000 + Math.random() * 900000);
      const expiryTime = new Date(currentTime + 10 * 60 * 1000); // 10 minutes

      if (otpRecord) {
        otpRecord.resetCode = resetCode;
        otpRecord.resetCodeExpiry = expiryTime;
        otpRecord.resendAttempts = 0;
        otpRecord.startsAt = new Date();
        await otpRecord.save();
      } else {
        await OtpModel.create({
          email: input.email,
          resetCode: resetCode,
          resetCodeExpiry: expiryTime,
          startsAt: new Date(),
        });
      }

      const transporter = nodemailer.createTransport({
        service: 'Gmail',
        auth: {
          user: process.env.EMAIL,
          pass: process.env.EMAIL_PASSWORD,
        },
      });

      await transporter.sendMail({
        from: `Bansidhar Food Product <${process.env.EMAIL}>`,
        to: user.email,
        subject: 'Password Reset Code',
        html: getPasswordResetTemplate({
          name: user.first_name,
          otp: resetCode,
        }),
      });

      return {
        status: true,
        message: 'Reset code sent successfully',
      };
    } catch (error) {
      throw new ApolloError(
        `An error occurred while sending the reset code: ${error}`,
        'SEND_RESET_CODE_ERROR'
      );
    }
  }

  async confrimCode(input: ConfrimCodeInput): Promise<SendOtpResponse> {
    try {
      const user = await UserModel.findOne({
        email: input.email.toLowerCase(),
      });
      if (!user) {
        throw new Error('Invalid email.');
      }

      const otp = await OtpModel.findOne({ email: input.email.toLowerCase() });
      if (!otp) {
        throw new Error('Invalid reset code.');
      }

      if (otp.resendAttempts >= 3) {
        throw new Error('Maximum retry attempts exceeded.');
      }

      if (dayjs().isAfter(dayjs(otp.resetCodeExpiry))) {
        throw new Error('Reset code has expired.');
      }

      if (otp.resetCode !== input.resetCode) {
        await OtpModel.findOneAndUpdate(
          { email: input.email.toLowerCase() },
          { $inc: { resendAttempts: 1 } }
        );
        throw new Error('Invalid reset code.');
      }
      const secret = `${process.env.JWT_SECRET}` as string;

      const resetToken = jwt.sign({ email: user.email }, secret, {
        expiresIn: '5m',
      });

      return {
        status: true,
        message: 'This code is valid',
        token: resetToken,
      };
    } catch (error) {
      throw new ApolloError(`${error}`, 'CONFIRM_CODE_ERROR');
    }
  }

  async adminresetPassword(
    input: AdminResetPasswordInput
  ): Promise<StandardResponse> {
    try {
      const secret = `${process.env.JWT_SECRET}` as string;

      const decoded = jwt.verify(input.token, secret) as {
        email: string;
      };

      if (decoded.email !== input.email.toLowerCase()) {
        throw new Error('Invalid reset token.');
      }

      const user = await UserModel.findOne({
        email: input.email.toLocaleLowerCase(),
      });
      if (!user) {
        throw new Error('User not found');
      }

      // Hash the new password
      const hashedPassword = await bcrypt.hash(input.newPassword, 12);
      user.password = hashedPassword;

      await OtpModel.findOneAndDelete({ email: input.email.toLowerCase() });

      await user.save();

      return {
        status: true,
        message: 'Password reset successfully',
      };
    } catch (error) {
      throw new ApolloError('Error resetting password', 'RESET_PASSWORD_ERROR');
    }
  }

  async allUsers(page: number, perPage: number, serach?: UserSearch) {
    try {
      logger.info('Fetching users list', {
        page,
        perPage,
        search: serach?.search || 'none',
        status_filter: serach?.status || 'none',
      });

      const query: any = {
        role: 'user', // Only show users with role 'user'
      };

      if (serach?.search?.trim()) {
        const searchRegex = new RegExp(serach.search, 'i');
        query.$or = [
          { first_name: { $regex: searchRegex } },
          { last_name: { $regex: searchRegex } },
        ];

        // Check if the search term is a valid number
        if (!isNaN(Number(serach.search))) {
          query.$or.push({ contact_number: Number(serach.search) });
        }
      }
      let sort = { createdAt: -1 };

      if (serach?.status) {
        query.status = serach.status;
      }
      if (serach?.createdOn) {
        // 1 for ascending, -1 for descending
        sort = { createdAt: serach.createdOn };
      }

      const paginatedResult = await paginate(
        UserModel,
        { page, perPage },
        query,
        sort
      );

      logger.info('Users list fetched successfully', {
        total_users: paginatedResult.paginationInfo?.totalItems || 0,
        page,
        perPage,
      });

      return paginatedResult;
    } catch (error) {
      logger.error('Failed to fetch users', {
        error: error instanceof Error ? error.message : 'Unknown error',
        page,
        perPage,
        search: serach?.search || 'none',
      });
      throw new ApolloError('Failed to fetch users', 'USERS_FETCH_FAILED', {
        error,
      });
    }
  }

  async user(id: string) {
    try {
      const user = await UserModel.findById(id);
      if (!user) {
        throw new Error('User not found');
      }
      return user;
    } catch (error) {
      throw new ApolloError('Failed to fetch user', 'USER_FETCH_FAILED', {
        error,
      });
    }
  }

  async updateUserInfo(input: UpdateuserInput, ctx: Context) {
    const { user } = ctx;
    logger.info('User update attempt', {
      user_id: input.id,
      updated_by: `${user.first_name} ${user.last_name}`,
    });

    const existing_user = await UserModel.findById({ _id: input.id });

    if (!existing_user) {
      throw new ApolloError('User not found', 'USER_NOT_FOUND');
    }

    const changedFields = getChangedFields(existing_user, input);

    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: input.id },
      {
        ...input,
        updatedBy: `${user.first_name} ${user.last_name}`,
      },
      { new: true }
    );

    if (Object.keys(changedFields).length > 0) {
      await USerHistoryModel.create({
        userId: existing_user._id,
        action_by: `${`${user?.first_name} ${user?.last_name}`}`,
        action_type: ActionType.UPDATE_USER,
        updatedAt: new Date(),

        ...changedFields,
      });
    }

    return updatedUser;
  }

  async deactiveUser(input: DeactiveUserInput, ctx: Context) {
    try {
      const { user } = ctx;

      if (!input._id || !input.deactivation_note) {
        throw new Error('Missing required fields');
      }
      const existing_user = await UserModel.findOne({ _id: input._id });
      if (!existing_user) {
        throw new Error('User not found');
      }

      if (existing_user.role === 'admin') {
        throw new Error('You cannot deactivate an admin');
      }

      existing_user.status = 'deactivated';
      existing_user.deactivation_note = input.deactivation_note;
      existing_user.deActivatedBy = `${user.first_name} ${user.last_name}`;
      existing_user.deActivatedAt = new Date();
      await existing_user.save();

      return {
        status: true,
        message: 'User deactivated successfully',
      };
    } catch (error) {
      throw new ApolloError(`${error}`, 'DEACTIVE_USER_ERROR');
    }
  }

  async resetPassword(input: ResetPasswordInput) {
    try {
      logger.info('Password reset attempt', {
        user_id: input._id,
      });

      const user = await UserModel.findById(input._id);
      if (!user) {
        logger.warn('Password reset failed - User not found', {
          user_id: input._id,
        });
        throw new Error('User not found');
      }

      const hashedPassword = await bcrypt.hash(input.new_password, 10);
      user.password = hashedPassword;
      await user.save();

      return {
        status: true,
        message: 'Password reset successfully',
      };
    } catch (error) {
      throw new ApolloError(
        `An error occurred while resetting the password: ${error}`,
        'RESET_PASSWORD_ERROR'
      );
    }
  }

  async updateUserPermissions(
    input: UpdatePermissionsInput
  ): Promise<StandardResponse> {
    try {
      const user = await UserModel.findById(input.userId);
      if (!user) {
        throw new ApolloError('User not found', 'USER_NOT_FOUND');
      }
      // Validate the permissions input
      if (
        typeof input.permissions !== 'object' ||
        Array.isArray(input.permissions)
      ) {
        throw new ApolloError(
          'Invalid permissions format',
          'INVALID_PERMISSIONS_FORMAT'
        );
      }

      user.permissions = input.permissions;
      await user.save();

      return {
        status: true,
        message: 'Permissions updated successfully',
      };
    } catch (error) {
      throw new ApolloError(
        `Failed to update permissions: ${error}`,
        'UPDATE_PERMISSIONS_ERROR'
      );
    }
  }

  async listPermissions(id: string) {
    try {
      const user = await UserModel.findById(id);
      if (!user) {
        throw new ApolloError('User not found', 'USER_NOT_FOUND');
      }

      return user.permissions;
    } catch (error) {
      throw new ApolloError(
        `Failed to fetch permissions: ${error}`,
        'FETCH_PERMISSIONS_ERROR'
      );
    }
  }
}

export default UserService;
