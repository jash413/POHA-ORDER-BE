export function checkPermission(user: any, requiredPermission: string) {
  if (user.role !== 'admin' && !user.permissions[requiredPermission]) {
    throw new Error('Permission denied');
  }
}
