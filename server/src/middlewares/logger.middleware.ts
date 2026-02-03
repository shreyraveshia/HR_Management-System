/**
 * Logger Middleware
 * 
 * Request logging and application logging with:
 * - Morgan for HTTP request logging
 * - Winston for application logging
 * - File transports for production
 * - Console colorized output for development
 */

import morgan, { StreamOptions } from 'morgan';
import winston, { format, transports } from 'winston';
import path from 'path';

// =====================================
// WINSTON LOGGER CONFIGURATION
// =====================================

/**
 * Log levels (from highest to lowest priority)
 */
const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
};

/**
 * Colors for each log level (development console)
 */
const colors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'white',
};

// Add colors to Winston
winston.addColors(colors);

/**
 * Determine log level based on environment
 * Development: debug (shows all)
 * Production: warn (shows warn and error only)
 */
const level = (): string => {
    const env = process.env.NODE_ENV || 'development';
    const isDevelopment = env === 'development';
    return isDevelopment ? 'debug' : 'warn';
};

/**
 * Custom format for log messages
 */
const logFormat = format.combine(
    // Add timestamp
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    // Handle errors with stack trace
    format.errors({ stack: true }),
    // Format metadata
    format.metadata({ fillExcept: ['message', 'level', 'timestamp'] }),
    // Custom print format
    format.printf(({ level, message, timestamp, metadata }) => {
        const meta = Object.keys(metadata).length ? JSON.stringify(metadata, null, 2) : '';
        return `[${timestamp}] ${level.toUpperCase()}: ${message} ${meta}`;
    })
);

/**
 * Console format with colors (development)
 */
const consoleFormat = format.combine(
    format.colorize({ all: true }),
    format.timestamp({ format: 'HH:mm:ss' }),
    format.printf(({ level, message, timestamp, metadata }) => {
        const meta =
            metadata && Object.keys(metadata).length
                ? `\n${JSON.stringify(metadata, null, 2)}`
                : '';
        return `[${timestamp}] ${level}: ${message}${meta}`;
    })
);

/**
 * Log file paths
 */
const logsDir = path.join(process.cwd(), 'logs');

/**
 * Winston transports configuration
 */
const winstonTransports: winston.transport[] = [];

// Console transport (always enabled in development, optional in production)
if (process.env.NODE_ENV !== 'production') {
    winstonTransports.push(
        new transports.Console({
            format: consoleFormat,
        })
    );
}

// File transports (all environments)
winstonTransports.push(
    // Error log file
    new transports.File({
        filename: path.join(logsDir, 'error.log'),
        level: 'error',
        format: logFormat,
        maxsize: 5 * 1024 * 1024, // 5MB
        maxFiles: 5,
    }),
    // Combined log file
    new transports.File({
        filename: path.join(logsDir, 'combined.log'),
        format: logFormat,
        maxsize: 5 * 1024 * 1024, // 5MB
        maxFiles: 5,
    })
);

/**
 * Create Winston logger instance
 */
const winstonLogger = winston.createLogger({
    level: level(),
    levels,
    transports: winstonTransports,
    // Don't exit on handled exceptions
    exitOnError: false,
});

// =====================================
// APPLICATION LOGGER
// =====================================

/**
 * Application logger with utility methods
 * 
 * Usage:
 * logger.info('User logged in', { userId: '123' });
 * logger.error('Failed to process', { error: err.message });
 */
export const logger = {
    /**
     * Log error message
     */
    error: (message: string, metadata?: Record<string, unknown>): void => {
        winstonLogger.error(message, metadata);
    },

    /**
     * Log warning message
     */
    warn: (message: string, metadata?: Record<string, unknown>): void => {
        winstonLogger.warn(message, metadata);
    },

    /**
     * Log info message
     */
    info: (message: string, metadata?: Record<string, unknown>): void => {
        winstonLogger.info(message, metadata);
    },

    /**
     * Log HTTP request (used by Morgan)
     */
    http: (message: string, metadata?: Record<string, unknown>): void => {
        winstonLogger.http(message, metadata);
    },

    /**
     * Log debug message
     */
    debug: (message: string, metadata?: Record<string, unknown>): void => {
        winstonLogger.debug(message, metadata);
    },
};

// =====================================
// MORGAN HTTP LOGGER
// =====================================

/**
 * Stream for Morgan to use Winston
 */
const stream: StreamOptions = {
    write: (message: string): void => {
        // Remove trailing newline from Morgan
        logger.http(message.trim());
    },
};

/**
 * Skip logging in test environment
 */
const skip = (): boolean => {
    const env = process.env.NODE_ENV || 'development';
    return env === 'test';
};

/**
 * Custom Morgan token for response time with color
 */
morgan.token('colored-status', (req, res) => {
    const status = res.statusCode;
    let color = '\x1b[32m'; // Green

    if (status >= 500) color = '\x1b[31m'; // Red
    else if (status >= 400) color = '\x1b[33m'; // Yellow
    else if (status >= 300) color = '\x1b[36m'; // Cyan

    return `${color}${status}\x1b[0m`;
});

/**
 * Custom Morgan format for development (colorized)
 */
const devFormat = ':method :url :colored-status :response-time ms - :res[content-length]';

/**
 * Morgan HTTP logger middleware
 * 
 * Development: Colorized, concise output
 * Production: Combined format (Apache-style)
 * 
 * Usage: app.use(morganMiddleware);
 */
export const morganMiddleware = morgan(
    process.env.NODE_ENV === 'production' ? 'combined' : devFormat,
    { stream, skip }
);

// =====================================
// REQUEST LOGGER MIDDLEWARE
// =====================================

import { Request, Response, NextFunction } from 'express';

/**
 * Detailed request logging middleware
 * 
 * Logs request details for debugging and monitoring
 * 
 * Usage: app.use(requestLogger);
 */
export const requestLogger = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    const start = Date.now();

    // Log when response finishes
    res.on('finish', () => {
        const duration = Date.now() - start;
        const logData = {
            method: req.method,
            url: req.originalUrl,
            status: res.statusCode,
            duration: `${duration}ms`,
            ip: req.ip,
            userAgent: req.get('user-agent'),
        };

        // Log based on status code
        if (res.statusCode >= 500) {
            logger.error('Request failed', logData);
        } else if (res.statusCode >= 400) {
            logger.warn('Request error', logData);
        } else {
            logger.debug('Request completed', logData);
        }
    });

    next();
};

export default {
    logger,
    morganMiddleware,
    requestLogger,
};
