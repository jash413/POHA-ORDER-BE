import 'reflect-metadata';
import { registerEnumType } from 'type-graphql';

export const ROLES = {
  HR: 'hr',
  MANAGER: 'manager',
  ADMIN: 'admin',
};

export enum Role {
  _HR = 'hr',
  _MANAGER = 'manager',
  _ADMIN = 'admin',
}

// Register the Role enum with TypeGraphQL
registerEnumType(Role, {
  name: 'Role',
});
