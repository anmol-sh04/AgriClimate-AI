import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { connectDatabase, isUsingFallbackStore } from './config/db.js';
import { ensureSeedData } from './services/dataStore.js';
import authRoutes from './routes/authRoutes.js';
import farmRoutes from './routes/farmRoutes.js';
import sensorRoutes from './routes/sensorRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import irrigationRoutes from './routes/irrigationRoutes.js';
import iotRoutes from './routes/iotRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*', credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'agriclimate-mern-backend',
    storageMode: isUsingFallbackStore() ? 'in-memory-demo-fallback' : 'mongodb',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/farms', farmRoutes);
app.use('/api/sensors', sensorRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/irrigation', irrigationRoutes);
app.use('/api/iot', iotRoutes);

app.use((err, req, res, next) => {
  console.error('[Error]', err);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

async function bootstrap() {
  await connectDatabase();
  await ensureSeedData();
  app.listen(PORT, () => {
    console.log(`[Server] AgriClimate AI MERN backend listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Failed]', err);
  process.exit(1);
});
