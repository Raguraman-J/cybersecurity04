const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const { errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Secure Database Connection
connectDB();

// 1. HTTP Headers Security (Helmet)
app.use(helmet());

// 2. Logging Middleware (Morgan)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// 3. CORS Configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true, // Enables standard cookie transportation across domains
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// 4. Data Sanitization & Body parsers with size limit controls (avoids massive payloads)
app.use(express.json({ limit: '10kb' })); 
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 5. Cookie Parser
app.use(cookieParser());

// 6. Security Rate Limiting
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Apply rate limiter specifically to login requests
app.use('/api/auth/login', loginRateLimiter);

// General route rate limiter to protect the server from general brute-force/DDoS
const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 100, // Limit each IP to 100 requests per 15 min window
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later',
  },
});
app.use('/api/', generalRateLimiter);

// 7. Route Mountings
app.use('/api/auth', authRoutes);

// Root path diagnostic route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SecureAuth MERN backend API service is operational.',
  });
});

// Catch-all route handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot find route ${req.originalUrl} on this server.`,
  });
});

// 8. Global Error Handler Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`[Server] SecureAuth MERN running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections gracefully
process.on('unhandledRejection', (err, promise) => {
  console.error(`[Unhandled Promise Rejection] Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
