/**
 * Dayflow HRMS - Server Entry Point
 * 
 * This is the main server file that sets up Express, MongoDB connection,
 * Socket.io, and all middlewares.
 */

import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';

import { connectDB } from './config/database';
import { errorHandler, notFound } from './middlewares/errorMiddleware';
import { logger } from './middlewares/logger.middleware';
import { initializeSocket } from './socket';
import { initCloudinary } from './utils/cloudinary';

// Import routes
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import attendanceRoutes from './routes/attendanceRoutes';
import leaveRoutes from './routes/leaveRoutes';
import salaryRoutes from './routes/salaryRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import announcementRoutes from './routes/announcement.routes';
import calendarRoutes from './routes/calendar.routes';

// Load environment variables
dotenv.config();

// Initialize Express app
const app: Express = express();
const httpServer = createServer(app);

// Initialize Socket.io
const io = new SocketServer(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        credentials: true,
    },
});

// Make io accessible to routes
app.set('io', io);

// Security middlewares
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parsing middlewares
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
} else {
    app.use(morgan('combined'));
}

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
    res.json({
        success: true,
        message: 'Dayflow HRMS API is running',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
    });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/salary', salaryRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/analytics', analyticsRoutes);

// Error handling middlewares
app.use(notFound);
app.use(errorHandler);

// Initialize Socket.io handlers
initializeSocket(io);

// Database connection and server start
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();
        logger.info('MongoDB connected successfully');

        // Initialize Cloudinary
        initCloudinary();
        logger.info('Cloudinary initialized successfully');

        httpServer.listen(PORT, () => {
            logger.info(`Server running on port ${PORT}`);
            logger.info(`Socket.io initialized`);
            logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║               🚀 DAYFLOW HRMS SERVER                       ║
║                                                            ║
║   Server:      http://localhost:${PORT}                      ║
║   Health:      http://localhost:${PORT}/api/health           ║
║   Environment: ${(process.env.NODE_ENV || 'development').padEnd(37)}║
║   Socket.io:   Enabled                                     ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
      `);
        });
    } catch (error) {
        logger.error('Failed to start server:', { error: error instanceof Error ? error.message : String(error) });
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

// Graceful shutdown handling
process.on('SIGTERM', () => {
    logger.info('SIGTERM received. Shutting down gracefully...');
    httpServer.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    logger.info('SIGINT received. Shutting down gracefully...');
    httpServer.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
    });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', { error: error.message, stack: error.stack });
    process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Rejection:', { reason: String(reason) });
});

startServer();

export { app, io, httpServer };
