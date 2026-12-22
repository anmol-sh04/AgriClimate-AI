import mongoose from 'mongoose';

let usingFallback = false;

export async function connectDatabase() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agriclimate_ai';
  const allowFallback = (process.env.ALLOW_IN_MEMORY_FALLBACK || 'true').toLowerCase() === 'true';

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3500 });
    usingFallback = false;
    console.log(`[DB] Connected to MongoDB at ${uri}`);
    return { mode: 'mongodb' };
  } catch (err) {
    if (!allowFallback) {
      throw err;
    }
    usingFallback = true;
    console.warn(`[DB] MongoDB unavailable (${err.message}). Running with seeded in-memory fallback store.`);
    return { mode: 'memory-fallback' };
  }
}

export function isUsingFallbackStore() {
  return usingFallback || mongoose.connection.readyState !== 1;
}
