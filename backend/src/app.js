import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Security middleware - Helmet for security headers
app.use(helmet());

// CORS configuration - Allow frontend origin
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global rate limiting for admin endpoints (1000 requests/hour per IP)
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60 * 60 * 1000, // 1 hour
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 1000,
  message: {
    error: {
      message: 'Too many requests from this IP, please try again later.',
      type: 'RateLimitError'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Skip rate limiting for the public scan endpoint
  skip: (req) => req.path.startsWith('/api/scan/')
});

// Apply global rate limiter to all /api routes except scan
app.use('/api', globalLimiter);

// Import routes
import authRoutes from './routes/auth.js';
import qrRoutes from './routes/qr.js';
import scanRoutes from './routes/scan.js';
import scansRoutes from './routes/scans.js';
import analyticsRoutes from './routes/analytics.js';

// Import error handling middleware
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Register API routes with prefixes
app.use('/api/auth', authRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/scan', scanRoutes);
app.use('/api/scans', scansRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404 handler for undefined routes
app.use(notFoundHandler);

// Centralized error handling middleware (must be last)
app.use(errorHandler);

export default app;
