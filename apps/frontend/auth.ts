import NextAuth, { NextAuthConfig } from 'next-auth';
import { JWT } from 'next-auth/jwt';
import credentials from 'next-auth/providers/credentials';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    credentials({
      name: 'Wallet',
      credentials: {
        walletAddress: { label: 'Wallet Address', type: 'text' },
        signature: { label: 'Signature', type: 'text' },
        nonce: { label: 'Nonce', type: 'text' },
        walletType: { label: 'Wallet Type', type: 'text' },
      },
      authorize: async credentials => {
        if (!credentials) return null;
        try {
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/login`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                walletAddress: credentials.walletAddress,
                signature: credentials.signature,
                nonce: credentials.nonce,
                walletType: credentials.walletType,
              }),
            }
          );

          const { token, user, error } = await res.json();
          if (res.ok && token) {
            return {
              id: user.id,
              profile: user.profile,
              token: token,
              walletAddress: user.walletAddress,
            };
          } else {
            throw new Error(error || 'Login failed');
          }
        } catch (error) {
          console.error('Login error:', error);
          return null;
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  jwt: {
    maxAge: 10 * 60, // 10 minutes
  },
  callbacks: {
    jwt: async ({ token, user, account }: any) => {
      if (account && account.type === 'credentials') {
        token.user = {
          id: user.id,
          token: user.token,
          walletAddress: user.walletAddress,
          profile: user.profile,
        };
      }
      return token;
    },
    session: async ({ session, token }: any) => {
      if (token?.user) {
        session.user = token.user;
      }
      return session;
    },
  },
} satisfies NextAuthConfig);
