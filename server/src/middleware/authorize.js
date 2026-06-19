import { Err } from '../utils/AppError.js';

/**
 * authorize('manager', 'admin') — returns middleware that checks req.user.role
 * against the allowed list. Must be used AFTER authenticate.
 */
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) {
      return next(Err.unauthorized());
    }
    if (!roles.includes(req.user.role)) {
      return next(Err.forbidden(`Requires one of roles: ${roles.join(', ')}`));
    }
    next();
  };

/**
 * Verifies the authenticated user's storeId matches the requested store.
 * Admins bypass this check. For managers / cashiers operating within their branch.
 */
export const authorizeStore = (getStoreId) => (req, _res, next) => {
  if (!req.user) {
    return next(Err.unauthorized());
  }
  if (req.user.role === 'admin') {
    return next();
  }
  const requestedStore = getStoreId(req);
  if (!requestedStore || req.user.storeId?.toString() !== requestedStore) {
    return next(Err.forbidden('You do not have access to this store'));
  }
  next();
};
