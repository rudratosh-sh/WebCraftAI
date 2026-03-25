import { RequestHandler } from 'express';

const FORBIDDEN = {
  error: {
    code: 'auth/forbidden',
    message: 'Admin access required',
  },
};

const adminMiddleware: RequestHandler = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json(FORBIDDEN);
    return;
  }

  next();
};

export default adminMiddleware;
