import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '@prisma/client';

export interface AuthRequest extends Request {
  user?: User;
}
export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    let token = req.cookies.token;
    if (!token && req.headers.authorization) {
      token = req.headers.authorization.split(' ')[1]; // Assuming Bearer Token
    }

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as {
      walletAddress: string;
    };
    const user = await prisma.user.findUnique({
      where: { walletAddress: decoded.walletAddress },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Attach the user object to the request
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
export const authBypass = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    let token = req.cookies.token;
    if (!token && req.headers.authorization) {
      token = req.headers.authorization.split(' ')[1]; // Assuming Bearer Token
    }

    if (!token) {
      next();
      return;
    }

    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET! || 'secret') as {
      walletAddress: string;
    };
    const user = await prisma.user.findUnique({
      where: { walletAddress: decoded.walletAddress },
    });

    if (!user) {
      next();
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    next();
  }
};
