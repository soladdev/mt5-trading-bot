import app from './app';
import logger from './utils/logger';
import {
  calculateBadges,
  customLogger,
  fetchAndProcessNFTs,
  fetchAndStoreNfts,
  getWalletTeddiesNFTs,
  processNftsOfUser,
} from './utils/methods';
import cron from 'node-cron';

// connect with databases
// connectWithDb();
let isRunning1 = false;
cron.schedule('* * * * *', async () => {
  if (isRunning1) {
    return;
  }

  isRunning1 = true;
  try {
    await calculateBadges();
  } catch (err) {
    logger.error('Failed to calculate badges:', err);
  } finally {
    isRunning1 = false;
  }
});

let isRunning2 = false;
cron.schedule('0 0 * * *', async () => {
  if (isRunning2) {
    return;
  }

  isRunning2 = true;
  try {
    await processNftsOfUser();
  } catch (err) {
    logger.error('Failed to calculate badges:', err);
  } finally {
    isRunning2 = false;
  }
});
// start server
const port = process.env.PORT || 3001;
app.listen(port, async () => {
  // getWalletTeddiesNFTs('DGuaEr9aX3G6NkBgGGqTZBJzUecFJhW599euJ9MWaaTR');

  // await fetchAndStoreNfts();
  // await fetchAndProcessNFTs();
  logger.info(`Server is running at port: ${port}`);
  customLogger('info', `Server is running at port: ${port}`);
});
