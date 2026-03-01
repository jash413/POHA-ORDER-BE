import mongoose from 'mongoose';
import { logger } from '../logger';

export async function connectToMongo() {
  logger.info('Connecting to MongoDB');
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    logger.info('MongoDB connected');
  } catch (error) {
    process.exit(1);
  }
}
