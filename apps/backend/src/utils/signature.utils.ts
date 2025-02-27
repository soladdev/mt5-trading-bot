import { PublicKey, Transaction } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import logger from './logger';

// Assuming an environment variable for the Solana RPC URL
const SOLANA_RPC_URL =
  process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const MEMO_PROGRAM_ID = new PublicKey(
  'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'
);
/**
 * Generates a random nonce.
 * @param walletAddress The wallet address for which the nonce is generated.
 * @returns A unique nonce as a string.
 */
export const generateNonce = (walletAddress: string): string => {
  return `${walletAddress}:${Date.now()}:${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Verifies the signature against the given nonce and wallet address.
 * @param walletAddress The wallet address as a base58 string.
 * @param signature The signature as a base58 string.
 * @param nonce The nonce that was signed.
 * @returns True if the signature is valid; otherwise, false.
 */
export const verifySignature = async (
  walletAddress: string,
  signature: number[],
  nonce: string,
  type: string = 'ledger'
): Promise<boolean> => {
  try {
    if (!walletAddress || !signature || !nonce) {
      return false;
    }

    if (type.toLowerCase() === 'ledger') {
      const signedTx = Transaction.from(Uint8Array.from(signature));

      try {
        // Ensure the transaction has enough instructions
        if (!signedTx.instructions || signedTx.instructions.length < 1) {
          logger.error('Not enough instructions in the transaction.');
          return false;
        }

        // Find the memo instruction
        const memoInstruction = signedTx.instructions.find(instruction =>
          instruction.programId.equals(MEMO_PROGRAM_ID)
        );

        if (!memoInstruction) {
          logger.error('Memo instruction not found in the transaction.');
          return false;
        }

        // Check if the data matches the nonce
        const memoData = new TextDecoder().decode(memoInstruction.data);
        if (memoData !== nonce) {
          logger.error('Nonce does not match.', memoData);
          return false;
        }

        // Verify signatures
        const feePayerPublicKey = signedTx.feePayer?.toBuffer();
        if (!feePayerPublicKey) {
          logger.error('Fee payer public key is missing.');
          return false;
        }

        // Verifying the signatures in the transaction
        if (!signedTx.verifySignatures()) {
          logger.error('Signature verification failed.');
          return false;
        }
      } catch (e) {
        logger.error('Error verifying signature:', e);
        return false;
      }

      return true;
    }

    const publicKey = new PublicKey(walletAddress).toBuffer();
    const signatureBuffer = Buffer.from(signature);

    const messageUint8 = new TextEncoder().encode(nonce);

    return nacl.sign.detached.verify(messageUint8, signatureBuffer, publicKey);
  } catch (error) {
    console.error('Error verifying signature:', error);
    return false;
  }
};
