// s3Client.ts

import { S3Client } from '@aws-sdk/client-s3';

class S3ClientSingleton {
  private static instance: S3Client;

  private constructor() {}

  public static getInstance(): S3Client {
    if (!S3ClientSingleton.instance) {
      S3ClientSingleton.instance = new S3Client({
        region: 'auto',
        endpoint: process.env.ENDPOINT_URL || '',
        credentials: {
          accessKeyId: process.env.ACCESS_KEY_ID || '',
          secretAccessKey: process.env.SECRET_ACCESS_KEY || '',
        },
        forcePathStyle: true,
      });
    }
    return S3ClientSingleton.instance;
  }
}

Object.freeze(S3ClientSingleton.getInstance());

export default S3ClientSingleton.getInstance();
