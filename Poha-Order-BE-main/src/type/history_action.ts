export const ActionType = {
  UPDATE_USER: 'update_user',
  UPDATE_PERMISSION: 'update_permission',
};
export type ActionTypeValues = (typeof ActionType)[keyof typeof ActionType];
