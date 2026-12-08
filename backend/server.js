import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import {
  getDefaultModel,
  getProviderBaseUrl,
  isAiConfigured,
} from './services/aiService.js';

export const createApp = () => {
  const app = express();

  app.use(helmet());

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'NOVA AI API',
      aiConfigured: isAiConfigured(),
      defaultModel: getDefaultModel(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/learning', learningRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`NOVA AI server running on http://localhost:${PORT}`);
      console.log(
        `AI Provider: ${getProviderBaseUrl()} | Default Model: ${getDefaultModel()}`
      );
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  startServer();
}
