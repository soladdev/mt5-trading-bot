import 'dotenv/config';
import express from 'express';

import authRoutes from './routes/auth.route';
import badgeRoutes from './routes/badge.route';
import profileRoutes from './routes/profile.route';
import nftRouets from './routes/nft.route';

import { errorHandler } from './middleware/error-handler';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import morgan from 'morgan';
import logger from './utils/logger';
import session from 'express-session';
import * as Sentry from '@sentry/node';

const app = express();

app.use(
  morgan('combined', {
    stream: {
      write: (message: string) => logger.info(message.trim()),
    },
  })
);

app.use(express.json({ limit: '100mb' }));
app.use(
  express.urlencoded({
    extended: true,
    limit: '50mb',
  })
);

const allowedOrigins: string[] = process.env.ALLOWED_ORIGINS?.split(',') || [];

const corsOptionsDelegate: cors.CorsOptionsDelegate<cors.CorsRequest> = (
  req: any,
  callback
) => {
  let corsOptions: cors.CorsOptions;
  if (
    req.header('Origin') &&
    allowedOrigins.indexOf(req.header('Origin')!) !== -1
  ) {
    corsOptions = { origin: true, credentials: true };
  } else {
    corsOptions = { origin: false };
  }
  callback(null, corsOptions);
};

app.use(
  session({
    secret: process.env.JWT_SECRET || 'secret',
    resave: false,
    saveUninitialized: true,
  })
);
app.use(cors(corsOptionsDelegate));
app.use(cookieParser());
app.get('/', (req, res) => {
  res.status(200).send('Hello World!');
});
app.use('/auth', authRoutes);
app.use('/api', badgeRoutes);
app.use('/api', profileRoutes);
app.use('/api', nftRouets);

Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

export default app;
