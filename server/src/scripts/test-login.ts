
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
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

const testLogin = async () => {
    await connectDB();

    try {
        const email = 'rajesh.kumar@dayflow.com';
        const password = 'password123';

        const user = await User.findOne({ email }).select('+password');

        if (!user) {
            console.log(`User ${email} NOT FOUND.`);
            return;
        }

        console.log(`\nTesting Login for: ${user.email}`);
        console.log(`Role: ${user.role}`);
        console.log(`Stored Hash: ${user.password}`);

        const isMatch = await bcrypt.compare(password, user.password || '');

        console.log(`\nPassword '${password}' match result: ${isMatch ? '✅ SUCCESS' : '❌ FAILED'}`);

        if (!isMatch) {
            // Debug: Try double hashing check?
            const rehash = await bcrypt.hash(password, 10);
            console.log(`New Hash of '${password}': ${rehash}`);
        }

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

testLogin();
