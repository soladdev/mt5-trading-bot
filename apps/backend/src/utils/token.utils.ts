import jwt from 'jsonwebtoken';

const SECRET_KEY = process.env.JWT_SECRET || 'secret';

/**
 * Generates a token for a given wallet address.
 * @param walletAddress The wallet address to encode in the token.
 * @returns A JWT as a string.
 */
export const generateToken = (walletAddress: string): string => {
  const token = jwt.sign({ walletAddress }, SECRET_KEY, { expiresIn: '365d' });
  return token;
};
