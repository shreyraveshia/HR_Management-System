import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

const cleanupDatabase = async () => {
    try {
        // Connect to MongoDB
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dayflow';
        const dbName = process.env.DB_NAME || 'dayflow';

        console.log('Connecting to MongoDB...');
        await mongoose.connect(mongoURI, { dbName });
        console.log(`Connected to database: ${mongoose.connection.name}`);

        // Get all collections
        const collections = await mongoose.connection.db.collections();

        if (collections.length === 0) {
            console.log('No collections found to clean.');
            process.exit(0);
        }

        console.log('Starting cleanup...');

        // Loop through collections and delete documents
        for (const collection of collections) {
            const collectionName = collection.collectionName;

            // Optional: Skip system collections if any (though usually hidden)
            if (collectionName.startsWith('system.')) continue;

            const result = await collection.deleteMany({});
            console.log(`Cleared collection: ${collectionName} (${result.deletedCount} documents deleted)`);
        }

        console.log('✅ Database cleanup completed successfully!');

        // Close connection
        await mongoose.connection.close();
        process.exit(0);

    } catch (error) {
        console.error('❌ Error cleaning database:', error);
        process.exit(1);
    }
};

cleanupDatabase();
