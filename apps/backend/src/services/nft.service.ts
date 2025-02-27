import { WhereClauseNFT } from '../utils/whereClause/where-clause-nft';

class NftService {
  async getNFTs(query: any) {
    const nftsObj = new WhereClauseNFT(query);
    return await nftsObj.exec();
  }
  async getUserNFTs(walletAddress: string) {
    const nftsObj = await prisma.user.findUnique({
      where: { walletAddress },
      select: { profile: { select: { ownedNftsMints: true } } },
    });
    return nftsObj?.profile?.ownedNftsMints || [];
  }
}

export { NftService };
