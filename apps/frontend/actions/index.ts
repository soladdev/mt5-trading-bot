'use server';

import { signOut, signIn } from '@/auth';

export const deleteSession = async (options?: any) => {
  await signOut(options);
};
export const loginUser = async (options?: any) => {
  return await signIn('credentials', options);
};
