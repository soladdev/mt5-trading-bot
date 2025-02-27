'use client';
import { SessionProvider } from 'next-auth/react';
import React from 'react';
import PhantomProvider from './PhantomProvider';

const Provider = ({
  children,
  session,
}: {
  children: React.ReactNode;
  session: any;
}) => {
  return (
    <SessionProvider session={session}>
      <PhantomProvider>{children}</PhantomProvider>
    </SessionProvider>
  );
};

export default Provider;
