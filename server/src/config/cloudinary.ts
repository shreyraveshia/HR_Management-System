/**
 * Cloudinary Configuration
 * 
 * File upload service configuration with:
 * - Cloudinary SDK setup
 * - Upload helper function with optimization
 * - Delete file function
 * - Image transformation presets
 */

import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';

// =====================================
// CLOUDINARY CONFIGURATION
// =====================================

/**
 * Initialize Cloudinary with environment credentials
 * Must be called before any upload operations
 */
export const configureCloudinary = (): void => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true, // Use HTTPS
    });

    console.log('☁️ Cloudinary configured successfully');
};

// =====================================
// UPLOAD OPTIONS PRESETS
// =====================================

/**
 * Preset configurations for different upload types
 */
export const uploadPresets = {
    // Profile pictures - small, square, optimized
    avatar: {
        folder: 'dayflow/avatars',
        transformation: [
            { width: 200, height: 200, crop: 'fill', gravity: 'face' },
            { quality: 'auto:good' },
            { format: 'auto' },
        ],
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    },

    // Documents - PDFs, etc.
    document: {
        folder: 'dayflow/documents',
        resource_type: 'raw' as const,
        allowed_formats: ['pdf', 'doc', 'docx', 'xls', 'xlsx'],
    },

    // General images
    image: {
        folder: 'dayflow/images',
        transformation: [
            { quality: 'auto:good' },
            { format: 'auto' },
        ],
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    },
};

// =====================================
// UPLOAD FUNCTIONS
// =====================================

/**
 * Upload result interface
 */
export interface UploadResult {
    success: boolean;
    url?: string;
    publicId?: string;
    error?: string;
}

/**
 * Upload a file to Cloudinary
 * 
 * @param file - Base64 string or file path
 * @param preset - Upload preset type ('avatar' | 'document' | 'image')
 * @param customOptions - Additional Cloudinary options
 * @returns Upload result with URL and public ID
 */
export const uploadFile = async (
    file: string,
    preset: keyof typeof uploadPresets = 'image',
    customOptions: Record<string, unknown> = {}
): Promise<UploadResult> => {
    try {
        const options = {
            ...uploadPresets[preset],
            ...customOptions,
        };

        const result: UploadApiResponse = await cloudinary.uploader.upload(file, options);

        return {
            success: true,
            url: result.secure_url,
            publicId: result.public_id,
        };
    } catch (error) {
        const cloudinaryError = error as UploadApiErrorResponse;
        console.error('❌ Cloudinary upload error:', cloudinaryError.message);

        return {
            success: false,
            error: cloudinaryError.message || 'Upload failed',
        };
    }
};

/**
 * Upload multiple files to Cloudinary
 * 
 * @param files - Array of base64 strings or file paths
 * @param preset - Upload preset type
 * @returns Array of upload results
 */
export const uploadMultipleFiles = async (
    files: string[],
    preset: keyof typeof uploadPresets = 'image'
): Promise<UploadResult[]> => {
    const uploadPromises = files.map((file) => uploadFile(file, preset));
    return Promise.all(uploadPromises);
};

// =====================================
// DELETE FUNCTIONS
// =====================================

/**
 * Delete a file from Cloudinary
 * 
 * @param publicId - The public ID of the file to delete
 * @param resourceType - Type of resource ('image' | 'raw' | 'video')
 * @returns Success status
 */
export const deleteFile = async (
    publicId: string,
    resourceType: 'image' | 'raw' | 'video' = 'image'
): Promise<{ success: boolean; error?: string }> => {
    try {
        const result = await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
        });

        if (result.result === 'ok') {
            return { success: true };
        } else {
            return { success: false, error: 'File not found or already deleted' };
        }
    } catch (error) {
        console.error('❌ Cloudinary delete error:', error);
        return { success: false, error: 'Delete operation failed' };
    }
};

/**
 * Delete multiple files from Cloudinary
 * 
 * @param publicIds - Array of public IDs to delete
 * @param resourceType - Type of resource
 * @returns Array of success statuses
 */
export const deleteMultipleFiles = async (
    publicIds: string[],
    resourceType: 'image' | 'raw' | 'video' = 'image'
): Promise<{ success: boolean; deleted: string[]; failed: string[] }> => {
    try {
        const result = await cloudinary.api.delete_resources(publicIds, {
            resource_type: resourceType,
        });

        const deleted = Object.keys(result.deleted).filter(
            (key) => result.deleted[key] === 'deleted'
        );
        const failed = Object.keys(result.deleted).filter(
            (key) => result.deleted[key] !== 'deleted'
        );

        return { success: true, deleted, failed };
    } catch (error) {
        console.error('❌ Cloudinary bulk delete error:', error);
        return { success: false, deleted: [], failed: publicIds };
    }
};

// =====================================
// UTILITY FUNCTIONS
// =====================================

/**
 * Generate an optimized image URL with transformations
 * 
 * @param publicId - The public ID of the image
 * @param options - Transformation options
 * @returns Optimized image URL
 */
export const getOptimizedUrl = (
    publicId: string,
    options: {
        width?: number;
        height?: number;
        crop?: string;
        quality?: string;
        format?: string;
    } = {}
): string => {
    const { width, height, crop = 'fill', quality = 'auto', format = 'auto' } = options;

    return cloudinary.url(publicId, {
        transformation: [
            { width, height, crop },
            { quality },
            { format },
        ],
        secure: true,
    });
};

export default {
    configureCloudinary,
    uploadFile,
    uploadMultipleFiles,
    deleteFile,
    deleteMultipleFiles,
    getOptimizedUrl,
    uploadPresets,
};
