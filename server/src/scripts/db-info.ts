
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const dbInfo = async () => {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/dayflow';
    console.log('Connecting to:', uri);

    try {
        const conn = await mongoose.connect(uri);
        console.log('Connected to:', conn.connection.name);

        const admin = conn.connection.db.admin();
        const dbs = await admin.listDatabases();
        console.log('\n--- DATABASES ---');
        dbs.databases.forEach(db => console.log(`- ${db.name} (${db.sizeOnDisk} bytes)`));

        console.log('\n--- CURRENT DB COLLECTIONS ---');
        const collections = await conn.connection.db.listCollections().toArray();
        for (const col of collections) {
            const count = await conn.connection.db.collection(col.name).countDocuments();
            console.log(`- ${col.name}: ${count} docs`);
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

dbInfo();
