/**
 * Test Email Script
 * 
 * Verifies email configuration by sending a test email
 * Usage: npx ts-node src/scripts/test-email.ts
 */

import dotenv from 'dotenv';
import path from 'path';
import { sendEmail } from '../utils/sendEmail';

// Load environment variables from server/.env
dotenv.config({ path: path.join(__dirname, '../../.env') });

const testEmail = async () => {
    console.log('📧 Testing Email Configuration...');
    console.log(`Host: ${process.env.EMAIL_HOST}`);
    console.log(`Port: ${process.env.EMAIL_PORT}`);
    console.log(`User: ${process.env.EMAIL_USER}`);

    // Validate config
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
        console.error('❌ Missing EMAIL_USER or EMAIL_PASSWORD in .env');
        process.exit(1);
    }

    try {
        const result = await sendEmail({
            to: process.env.EMAIL_USER, // Send to self
            subject: 'Test Email from Dayflow HRMS',
            html: `
                <div style="font-family: sans-serif; padding: 20px;">
                    <h1 style="color: #6366f1;">Test Email 📧</h1>
                    <p>This is a test email from Dayflow HRMS to verify the email configuration.</p>
                    <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
                    <p>If you received this, the email system is working correctly! ✅</p>
                </div>
            `,
            text: 'This is a test email from Dayflow HRMS. If you received this, the email system is working correctly!',
        });

        if (result.success) {
            console.log('✅ Email sent successfully!');
            console.log('Message ID:', result.messageId);
        } else {
            console.error('❌ Failed to send email:', result.error);
        }
    } catch (error) {
        console.error('❌ Unexpected error:', error);
    } finally {
        process.exit(0);
    }
};

testEmail();
