'use client';

import { deleteSession, loginUser } from '@/actions';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import {
  Connection,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js';
import { Layers2, Link, RefreshCwOff } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { startTransition, useEffect, useState } from 'react';

enum CopyFeedbackType {
  Wallet = 'wallet',
  Url = 'url',
}
const MEMO_PROGRAM_ID = new PublicKey(
  'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'
);

interface CopyFeedback {
  [CopyFeedbackType.Wallet]: string;
  [CopyFeedbackType.Url]: string;
}

const INITIAL_COPY_FEEDBACK: CopyFeedback = {
  [CopyFeedbackType.Wallet]: 'Copy Address',
  [CopyFeedbackType.Url]: 'Copy URL',
};
const AddressClamper = (
  walletAddress: string,
  startLength = 6,
  endLength = 4
) => {
  return walletAddress.length > startLength + endLength
    ? `${walletAddress.substring(0, startLength)}...${walletAddress.substring(walletAddress.length - endLength)}`
    : walletAddress;
};
const MyWallet = () => {
  const [isLedger, setIsLedger] = useState('');
  const session = useSession();
  const wallet = useWallet();
  const { setVisible } = useWalletModal();
  const path = usePathname();
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback>(
    INITIAL_COPY_FEEDBACK
  );
  const [url, setUrl] = useState('');

  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
  const [isLedgerSwitch, setIsLedgerSwitch] = useState(false);

  const walletAddress = wallet?.publicKey?.toString() || '';
  const clampedAddress = AddressClamper(walletAddress);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setUrl(`${window.location.protocol}//${window.location.host}${path}`);
    }
  }, [path]);

  const handleCopy = async (text: string, type: CopyFeedbackType) => {
    try {
      await navigator.clipboard.writeText(text);
      const newFeedback = { ...copyFeedback, [type]: 'Copied!' };
      setCopyFeedback(newFeedback);
      setTimeout(() => {
        setCopyFeedback({
          ...newFeedback,
          [type]: INITIAL_COPY_FEEDBACK[type],
        });
      }, 1500);
    } catch (err) {
      console.error('Error copying text to clipboard', err);
    }
  };

  const handleDisconnect = async () => {
    await wallet.disconnect();
    await deleteSession({ redirect: true });
  };

  const buildAuthTx = async (nonce: string): Promise<Transaction> => {
    const tx = new Transaction();

    tx.add(
      new TransactionInstruction({
        programId: MEMO_PROGRAM_ID,
        keys: [],
        data: Buffer.from(nonce, 'utf8'),
      })
    );
    return tx;
  };
  const authenticateWithWallet = async () => {
    if (!wallet) {
      return console.error('Wallet not found');
    }
    if (session.status === 'authenticated') return;

    try {
      const nonceResponse = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/nonce`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ walletAddress }),
        }
      );

      const nonceData = await nonceResponse.json();
      if (!nonceResponse.ok) {
        await wallet.disconnect();
        throw new Error(nonceData.message || 'Failed to fetch nonce');
      }
      let signature: any = '';

      if (isLedger === 'no' && wallet.signMessage) {
        signature = await wallet.signMessage(
          new TextEncoder().encode(nonceData.nonce)
        );
      } else if (isLedger === 'yes' && wallet.signTransaction) {
        const connection = new Connection(
          'https://purple-proud-telescope.solana-mainnet.quiknode.pro/f4e59ecf498c125f3059e377b922118b8367b371/',
          'confirmed'
        );
        const tx = await buildAuthTx(nonceData.nonce);
        tx.feePayer = wallet.publicKey!;
        tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
        if (!wallet.signTransaction) {
          await wallet.disconnect();
          throw new Error('Wallet does not support signTransaction');
        }
        const signedTx = await wallet.signTransaction(tx);
        signature = signedTx.serialize();
      } else {
        await wallet.disconnect();
        throw new Error(
          'Wallet does not support signMessage or signTransaction'
        );
      }

      try {
        await loginUser({
          walletAddress,
          signature: JSON.stringify({
            type: 'Buffer',
            data: Array.from(signature),
          }),
          nonce: nonceData.nonce,
          walletType: isLedger === 'yes' ? 'ledger' : 'other',
          redirect: true,
        });
      } catch (error: any) {
        await wallet.disconnect();
        alert(
          'Please check if you have any teddies before login, otherwise buy one first. :)'
        );
      }
    } catch (error: any) {
      await wallet.disconnect();
      console.error('Authentication error:', error.message);
    } finally {
      setIsLedger('');
    }
  };

  const connectAndAuthenticate = async () => {
    if (wallet.wallet && !wallet.connected) {
      await wallet.connect().catch(console.error);
    }
    if (wallet.connected && session.status === 'unauthenticated') {
      authenticateWithWallet();
    }
  };

  useEffect(() => {
    if (!isLedger && wallet.wallet && session.status === 'unauthenticated') {
      const adapterName = wallet?.wallet.adapter?.name?.toLowerCase();
      if (adapterName.includes('ledger')) {
        setIsLedger('yes');
      } else {
        setIsLedgerModalOpen(true);
      }
    } else {
      connectAndAuthenticate();
    }
  }, [wallet.connected, session.status, isLedger]);

  useEffect(() => {
    if (wallet && session.status === 'authenticated') {
      const walletAddressFromSession = session.data?.user.walletAddress;
      if (walletAddress && walletAddress !== walletAddressFromSession) {
        handleDisconnect();
      }
    }
  }, [wallet, session.status, walletAddress]);

  const handleSignInModal = () => {
    console.log(wallet.wallet?.adapter.name);
    startTransition(() => {
      setIsLedger(isLedgerSwitch ? 'yes' : 'no');
      setIsLedgerModalOpen(false);
    });
  };

  return (
    <>
      {!wallet.connected ? (
        <div
          onClick={() => setVisible(true)}
          className='bg-secondary text-clear cursor-pointer hover:bg-secondary/90 inline-flex items-center select-none shadow-[4px_7px_0px_0px_rgba(51,51,51,1)] hover:shadow-[3px_5px_0px_0px_rgba(51,51,51,1)] transition-all font-title justify-center whitespace-nowrap rounded-[10px] font-medium h-11 px-4 py-2'
        >
          Connect Wallet
        </div>
      ) : (
        <Popover modal={false}>
          <PopoverTrigger disabled={!wallet.connected}>
            <div className='bg-secondary text-clear hover:bg-secondary/90 inline-flex items-center select-none shadow-[4px_7px_0px_0px_rgba(51,51,51,1)] hover:shadow-[3px_5px_0px_0px_rgba(51,51,51,1)] transition-all font-title justify-center whitespace-nowrap rounded-[10px] font-medium h-11 px-4 py-2'>
              {clampedAddress}
            </div>
          </PopoverTrigger>
          <PopoverContent
            collisionPadding={{ right: 24, top: 24 }}
            className='w-[170px] rounded-lg lg:rounded-xl border-primary relative overflow-hidden text-[17px] p-1 mt-2'
          >
            <div className='flex flex-col'>
              <div
                onClick={() =>
                  handleCopy(walletAddress, CopyFeedbackType.Wallet)
                }
                className='flex items-center gap-3 justify-between cursor-pointer group hover:bg-primary transition-colors px-2 py-2 rounded-lg'
              >
                <p className='whitespace-nowrap transition-colors select-none font-medium'>
                  {copyFeedback.wallet}
                </p>
                <Layers2 size={18} className='text-black' />
              </div>
              <div
                onClick={() => handleCopy(url, CopyFeedbackType.Url)}
                className='flex items-center gap-3 justify-between cursor-pointer group hover:bg-primary transition-colors px-2 py-2 rounded-lg'
              >
                <p className='whitespace-nowrap transition-colors select-none font-medium'>
                  {copyFeedback.url}
                </p>
                <Link size={18} className='text-black' />
              </div>
              <div
                onClick={handleDisconnect}
                className='flex items-center gap-3 justify-between cursor-pointer group hover:bg-primary px-2 py-2 rounded-lg'
              >
                <p className='whitespace-nowrap transition-colors select-none font-medium'>
                  Disconnect
                </p>
                <RefreshCwOff size={18} className='text-black' />
              </div>
            </div>
          </PopoverContent>
        </Popover>
      )}

      <Dialog
        open={isLedgerModalOpen}
        onOpenChange={() => {
          setIsLedgerModalOpen(prev => !prev);
          wallet.disconnect();
        }}
      >
        <DialogContent className='sm:max-w-[425px] bg-[#10141F] text-white border-none'>
          <DialogHeader>
            <DialogTitle>Are you using a Ledger?</DialogTitle>
          </DialogHeader>
          <Switch
            id='ledger'
            onCheckedChange={(e: any) => setIsLedgerSwitch(prev => !prev)}
            checked={isLedgerSwitch}
          />
          <DialogFooter className=''>
            <button
              className='rounded-lg bg-secondary hover:bg-secondary/80 transition-colors px-4 py-2 font-bold'
              onClick={handleSignInModal}
            >
              Sign In
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MyWallet;
