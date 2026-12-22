import dotenv from "dotenv";
import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import recipeRoutes from './routes/recipes.js';
import pantryRoutes from './routes/pantry.js';
import mealPlanRoutes from './routes/mealPlans.js';
import shoppingListRoutes from './routes/shoppingList.js';
<<<<<<< Updated upstream
=======
import communityRoutes from './routes/community.js';
import notificationRoutes from './routes/notifications.js';
import messageRoutes from './routes/messages.js';
import { configureSocket } from './socket.js';
import { setSocketInstance } from './socketState.js';
>>>>>>> Stashed changes
import { requireJsonContentType } from "./middleware/security.js";
import authRateLimit from "./middleware/authRateLimit.js";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const isProduction = process.env.NODE_ENV === 'production';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const defaultDevOrigins = ['http://localhost:5173', 'http://localhost:5174'];
const fallbackOrigins = isProduction
  ? [process.env.FRONTEND_URL].filter(Boolean)
  : defaultDevOrigins;

const allowedOrigins = [...new Set((configuredOrigins.length ? configuredOrigins : fallbackOrigins))];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS origin denied'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.originalUrl === '/api/messages' || req.originalUrl.startsWith('/api/messages/'),
  message: { success: false, message: 'Too many requests, please try again later' }
});

// Middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(globalLimiter);

// Strict limiter for credential/registration/reset/exchange endpoints only.
app.use('/api/auth', authRateLimit);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requireJsonContentType);

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/pantry', pantryRoutes);
app.use('/api/meal-plans', mealPlanRoutes);
app.use('/api/shopping-list', shoppingListRoutes);
<<<<<<< Updated upstream
=======
app.use('/api/community', communityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
>>>>>>> Stashed changes

// Health check (used by Render)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

if (isProduction) {
  const frontendDistPath = path.join(__dirname, '../frontend/dist');
  const frontendIndexPath = path.join(frontendDistPath, 'index.html');
  app.use(express.static(frontendDistPath));

  // SPA fallback. Express 5 no longer accepts the bare '*' wildcard.
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || !fs.existsSync(frontendIndexPath)) {
      return next();
    }
    res.sendFile(frontendIndexPath);
  });
}

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('Unhandled API error:', err);

  if (err.message === 'CORS origin denied') {
    return res.status(403).json({
      success: false,
      message: 'Origin not allowed by CORS policy'
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message
  });
});

const PORT = process.env.PORT || 5001;

const httpServer = http.createServer(app);
const io = configureSocket(httpServer, allowedOrigins);
setSocketInstance(io);
app.set('io', io);

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`API URL: http://localhost:${PORT}/api`);
  console.log(`Database: ${process.env.DATABASE_URL ? 'Connected' : 'Not configured'}`);
  console.log(`\nServer is ready to accept requests!`);
});
