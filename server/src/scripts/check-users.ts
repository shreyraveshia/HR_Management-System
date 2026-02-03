
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import User from '../models/User.model';

// Load env vars
dotenv.config({ path: path.join(__dirname, '../../.env') });

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/dayflow');
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error: ${error}`);
        process.exit(1);
    }
};

const checkUsers = async () => {
    await connectDB();

    try {
        const users = await User.find({}).select('+password');
        console.log('\n--- USERS IN DB ---');
        users.forEach(u => {
            console.log(`
Email: ${u.email}
Role: '${u.role}'
Name: ${u.personalDetails?.firstName} ${u.personalDetails?.lastName}
Verified: ${u.isVerified}
Password (Hash): ${u.password ? u.password.substring(0, 20) + '...' : 'MISSING'}
            `);
        });
        console.log('-------------------\n');
    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

checkUsers();
