import { Request, Response } from 'express';
import { NftService } from '../services/nft.service';
import { Nft, OwnedNftMint } from '@prisma/client';
import logger from '../utils/logger';

class NftController {
  private nftService: NftService;

  constructor() {
    this.nftService = new NftService();
  }

  getNFTs = async (req: Request, res: Response) => {
    try {
      const { walletAddress, filter, ...q } = req.query;
      const userNfts: OwnedNftMint[] = walletAddress
        ? await this.nftService.getUserNFTs(walletAddress as string)
        : [];

      const updatedFilter = {
        ...(filter as any),
      };
      if (walletAddress) {
        updatedFilter.mint = { in: userNfts.map(nft => nft.mint) };
      }
      q.filter = updatedFilter;
      const result = await this.nftService.getNFTs(q);

      if (walletAddress) {
        const userNftsMap = new Map(userNfts.map(nft => [nft.mint, nft]));
        result.documents = result.documents.map((nft: any) => {
          const ownedNft = userNftsMap.get(nft.mint);
          return ownedNft
            ? {
                ...nft,
                streak: ownedNft.streak,
                neverListed: ownedNft.neverListed,
                latestSignature: ownedNft.latestSignature,
              }
            : nft;
        });
      }

      res.status(200).json({ success: true, ...result });
    } catch (error) {
      res
        .status(500)
        .json({ success: false, message: (error as Error).message });
    }
  };

  processNftsOfUser = async (req: Request, res: Response) => {
    try {
      const { mints } = req.body;
      res.send();
      for (const mint of mints) {
        try {
          await prisma.ownedNftMint.updateMany({
            where: {
              mint: mint.mint,
            },
            data: {
              streak: mint.streak,
              neverListed: mint.neverListed,
              latestSignature: mint.latestSignature,
            },
          });
        } catch (error) {
          logger.error(
            `Error updating ownedNftMint with mint ${mint.mint}`,
            error
          );
        }
      }

      // res.send();
    } catch (error: any) {
      logger.error(error.message || 'something is wrong', error);
      // res.send();
    }
  };
}

export { NftController };
