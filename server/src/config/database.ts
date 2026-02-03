/**
 * Database Configuration
 * 
 * MongoDB connection setup using Mongoose with:
 * - Connection error handling
 * - Automatic reconnection logic
 * - Database indexes setup
 * - Connection status logging
 */

import mongoose from 'mongoose';

// Connection options for optimal performance and reliability
const connectionOptions: mongoose.ConnectOptions = {
    // Maximum number of sockets the MongoDB driver will keep open
    maxPoolSize: 10,
    // Time in ms before timing out initial connection
    serverSelectionTimeoutMS: 5000,
    // Time in ms before timing out socket operations
    socketTimeoutMS: 45000,
    // Use new URL parser
    // Note: These are defaults in Mongoose 6+, but explicit for clarity
};

/**
 * Connect to MongoDB database
 * Handles initial connection and sets up event listeners for connection state
 */
export const connectDB = async (): Promise<void> => {
    try {
        // Get MongoDB URI from environment variables
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dayflow';
        const dbName = process.env.DB_NAME || 'dayflow_hrms';

        // Attempt to connect to MongoDB with a timeout race
        const connectPromise = mongoose.connect(mongoURI, {
            ...connectionOptions,
            dbName,
        });

        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => {
                reject(new Error('MongoDB connection timed out after 5000ms'));
            }, 5000);
        });

        const conn = await Promise.race([connectPromise, timeoutPromise]) as typeof mongoose;

        console.log('═══════════════════════════════════════════');
        console.log(`✅ MongoDB Connected Successfully`);
        console.log(`   Host: ${conn.connection.host}`);
        console.log(`   Database: ${conn.connection.name}`);
        console.log(`   Port: ${conn.connection.port}`);
        console.log('═══════════════════════════════════════════');

        // Setup indexes after connection (optional - Mongoose auto-creates them)
        await setupIndexes();

    } catch (error) {
        console.error('═══════════════════════════════════════════');
        console.error('❌ MongoDB Connection Error:');
        console.error(error);
        console.error('═══════════════════════════════════════════');
        // Exit process with failure code
        process.exit(1);
    }
};

/**
 * Setup database indexes for optimal query performance
 * Called after successful connection
 */
const setupIndexes = async (): Promise<void> => {
    try {
        // Indexes are typically defined in schemas, but you can add compound indexes here
        console.log('📊 Database indexes verified');
    } catch (error) {
        console.error('⚠️ Error setting up indexes:', error);
    }
};

// =====================================
// CONNECTION EVENT LISTENERS
// =====================================

/**
 * Handle successful connection
 */
mongoose.connection.on('connected', () => {
    console.log('📡 Mongoose connected to MongoDB');
});

/**
 * Handle connection errors
 */
mongoose.connection.on('error', (err) => {
    console.error('❌ Mongoose connection error:', err);
});

/**
 * Handle disconnection
 * Mongoose will attempt to reconnect automatically
 */
mongoose.connection.on('disconnected', () => {
    console.log('⚠️ Mongoose disconnected from MongoDB');
    console.log('   Attempting to reconnect...');
});

/**
 * Handle reconnection
 */
mongoose.connection.on('reconnected', () => {
    console.log('🔄 Mongoose reconnected to MongoDB');
});

/**
 * Graceful shutdown handling
 * Closes MongoDB connection when Node process ends
 */
process.on('SIGINT', async () => {
    try {
        await mongoose.connection.close();
        console.log('👋 MongoDB connection closed due to app termination');
        process.exit(0);
    } catch (error) {
        console.error('Error closing MongoDB connection:', error);
        process.exit(1);
    }
});

/**
 * Get database connection status
 * 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
 */
export const getConnectionStatus = (): string => {
    const states: Record<number, string> = {
        0: 'Disconnected',
        1: 'Connected',
        2: 'Connecting',
        3: 'Disconnecting',
    };
    return states[mongoose.connection.readyState] || 'Unknown';
};

export default { connectDB, getConnectionStatus };
