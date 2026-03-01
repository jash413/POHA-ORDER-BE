import { Request, Response } from 'express';
import { User } from '../modules/User/user.schema';

interface Context {
  req: Request;
  res: Response;
  user: User;
}

export default Context;
