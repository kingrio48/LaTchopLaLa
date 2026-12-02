import mongoose from 'mongoose';
import { logger } from '../logging/logger.js';

const MONGO_CONNECTION_OPTIONS = {
  serverSelectionTimeoutMS: 5000,
  maxPoolSize: 10,
  minPoolSize: 0,
};

export const connectMongo = async (mongoUri: string): Promise<void> => {
  await mongoose.connect(mongoUri, MONGO_CONNECTION_OPTIONS);
  logger.info('Connexion MongoDB établie.', {
    database: mongoose.connection.name,
  });
};

export const isMongoConnected = (): boolean => mongoose.connection.readyState === 1;

export const disconnectMongo = async (): Promise<void> => {
  await mongoose.disconnect();
};
