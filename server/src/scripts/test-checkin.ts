/**
 * Test Attendance Check-in - Writes output to file
 * Run: npx ts-node --transpile-only src/scripts/test-checkin.ts
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import Attendance from '../models/Attendance.model';

dotenv.config();

const outputFile = path.join(__dirname, 'checkin-test-output.txt');
const log = (msg: string) => {
    console.log(msg);
    fs.appendFileSync(outputFile, msg + '\n');
};

const testCheckIn = async () => {
    // Clear previous output
    fs.writeFileSync(outputFile, '=== Check-in Test Output ===\n\n');

    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/dayflow';
        log('Connecting to MongoDB...');
        await mongoose.connect(mongoUri);
        log('MongoDB connected');

        const testUserId = '69823b1f4c6d85ce249ef211';

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        log(`Date range: ${today.toISOString()} to ${todayEnd.toISOString()}`);

        // Check existing
        const existing = await Attendance.findOne({
            userId: testUserId,
            date: { $gte: today, $lte: todayEnd },
        });
        log(`Existing attendance: ${existing ? JSON.stringify(existing.toObject(), null, 2) : 'None'}`);

        // List all attendance for user
        const allRecords = await Attendance.find({ userId: testUserId }).sort({ date: -1 }).limit(5);
        log(`\nRecent records (${allRecords.length}):`);
        allRecords.forEach((r, i) => {
            log(`  ${i + 1}. date=${r.date.toISOString()}, status=${r.status}, checkIn=${r.checkIn}`);
        });

        // Try to save new record
        log('\n--- Testing Save ---');
        const newAtt = new Attendance({
            userId: testUserId,
            date: today,
            checkIn: new Date(),
            status: 'present',
            isLate: false,
        });

        try {
            await newAtt.save();
            log('SUCCESS: Attendance saved!');
        } catch (saveErr: any) {
            log(`SAVE ERROR: ${saveErr.message}`);
            log(`Error name: ${saveErr.name}`);
            log(`Error code: ${saveErr.code}`);
            log(`KeyPattern: ${JSON.stringify(saveErr.keyPattern)}`);
            log(`KeyValue: ${JSON.stringify(saveErr.keyValue)}`);
        }

    } catch (error: any) {
        log(`GENERAL ERROR: ${error.message}`);
        log(`Stack: ${error.stack}`);
    } finally {
        await mongoose.disconnect();
        log('\nDisconnected from MongoDB');
        log(`\nOutput saved to: ${outputFile}`);
    }
};

testCheckIn();
