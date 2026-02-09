
import dotenv from 'dotenv';
import { v2 as cloudinary } from 'cloudinary';
import path from 'path';

// Load env
dotenv.config({ path: path.join(__dirname, '../../.env') });

console.log('--- Cloudinary Diagnostic ---');
console.log('Cloud Name:', process.env.CLOUDINARY_CLOUD_NAME);
console.log('API Key:', process.env.CLOUDINARY_API_KEY ? 'Present' : 'Missing');
console.log('API Secret:', process.env.CLOUDINARY_API_SECRET ? 'Present' : 'Missing');

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function testUpload() {
    try {
        console.log('\nAttempting test upload to Cloudinary...');
        // Upload a small sample image (base64 transparent pixel)
        const sampleImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

        const result = await cloudinary.uploader.upload(sampleImage, {
            folder: 'dayflow/test',
            resource_type: 'auto'
        });

        console.log('✅ Upload Success!');
        console.log('Public ID:', result.public_id);
        console.log('Secure URL:', result.secure_url);
    } catch (error: any) {
        console.error('❌ Upload Failed!');
        console.error('Error Message:', error.message);
        console.error('Full Error:', JSON.stringify(error, null, 2));
    }
}

testUpload();
