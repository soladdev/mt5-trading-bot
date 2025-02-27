import express from 'express';
import { NftController } from '../controllers/nft.controller';

const router = express.Router();
const nftController = new NftController();

router.get('/nfts', nftController.getNFTs);
router.post('/nfts/webhook', nftController.processNftsOfUser);
export default router;
