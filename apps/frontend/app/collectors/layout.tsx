import CollectorProvider from '@/components/providers/CollectorProvider';

export default function CollectorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div>{children}</div>;
}
