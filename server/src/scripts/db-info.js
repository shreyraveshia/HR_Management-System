
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const dbInfo = async () => {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/dayflow';
    const dbName = process.env.DB_NAME || 'dayflow_hrms';
    console.log('Connecting to URI:', uri);
    console.log('Target DB Name:', dbName);

    try {
        const conn = await mongoose.connect(uri, { dbName });
        console.log('Connected to DB:', conn.connection.name);

        console.log('\n--- USERS ---');
        const users = await conn.connection.db.collection('users').find({}).toArray();
        users.forEach(u => {
            console.log(`- ${u.personalDetails?.firstName} ${u.personalDetails?.lastName} (${u.email}) [${u.role}] - ID: ${u._id}`);
        });

        console.log('\n--- COLLECTIONS & COUNTS ---');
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
