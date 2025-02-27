import { auth } from '@/auth';
import MobileView from '@/components/general/MobileView';
import ReactLenisComponent from '@/components/general/ReactLenisComponent';
import Header from '@/components/navigation/Header';
import Provider from '@/components/providers/Provider';
import 'bootstrap-icons/font/bootstrap-icons.css';
import type { Metadata } from 'next';
import { Quicksand } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import Faq from '@/components/general/Faq';
require('@solana/wallet-adapter-react-ui/styles.css');

const quicksand = Quicksand({
  subsets: ['latin'],
  variable: '--font-quicksand',
  display: 'swap',
});

const rectal = localFont({
  src: '../public/fonts/rectal.woff2',
  variable: '--font-rectal',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://playteddies.com'),
  title: 'Teddies Collector Profile',
  description:
    'Explore the collector profile and its unique features. Perfect for collectors and teddy enthusiasts',
  keywords: ['teddies', 'collector', 'nft', 'solana', 'badge', 'rank'],
  openGraph: {
    title: 'Teddies Collector Profile',
    description:
      'Explore the collector profile and its unique features. Perfect for collectors and teddy enthusiasts',
    images: ['/img/teddies-website.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Teddies Collector Profile',
    description:
      'Explore the collector profile and its unique features. Perfect for collectors and teddy enthusiasts',
    images: ['/img/teddies-website.png'],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang='en' className='overflow-y-hidden h-full overscroll-y-none'>
      <body
        className={`${quicksand.variable} ${rectal.variable} bg-white text-black font-text relative text min-h-screen`}
      >
        <Provider session={session}>
          <ReactLenisComponent>
            <div className='desktop-container'>
              <Header />
              <Faq />
              {children}
            </div>
            <div className='mobile-container'>
              <MobileView />
            </div>
          </ReactLenisComponent>
        </Provider>
      </body>
    </html>
  );
}
