/**
 * Cloudinary Upload Utility
 * 
 * File upload and management functions for Cloudinary
 */

import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';

// =====================================
// INTERFACES
// =====================================

interface UploadResult {
    success: boolean;
    public_id?: string;
    secure_url?: string;
    error?: string;
}

interface DeleteResult {
    success: boolean;
    result?: string;
    error?: string;
}

// =====================================
// CONFIGURATION
// =====================================

/**
 * Initialize Cloudinary configuration
 */
export const initCloudinary = (): void => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });
};

// =====================================
// UPLOAD FUNCTIONS
// =====================================

/**
 * Upload file to Cloudinary
 * 
 * @param fileData - File buffer or base64 data URI
 * @param folder - Destination folder in Cloudinary
 * @param options - Additional upload options
 * @returns Upload result with public_id and secure_url
 */
export const uploadToCloudinary = async (
    fileData: Buffer | string,
    folder: string = 'dayflow-hrms',
    options: {
        width?: number;
        height?: number;
        crop?: string;
        format?: string;
        transformation?: object[];
        resource_type?: 'image' | 'video' | 'raw' | 'auto';
    } = {}
): Promise<UploadResult> => {
    return new Promise((resolve) => {
        // If it's a buffer, we'll convert it to a generic data URI.
        // NOTE: It is much better to pass a Data URI directly using fileToDataUri mapping.
        const fileToUpload = typeof fileData === 'string'
            ? fileData
            : `data:application/octet-stream;base64,${fileData.toString('base64')}`;

        // Upload options
        const uploadOptions: Record<string, unknown> = {
            folder,
            resource_type: options.resource_type || 'auto',
            ...options,
        };

        // Add transformations for images
        if (options.width || options.height) {
            uploadOptions.transformation = [
                {
                    width: options.width || 500,
                    height: options.height || 500,
                    crop: options.crop || 'fill',
                    quality: 'auto',
                    fetch_format: options.format || 'auto',
                },
            ];
        }

        cloudinary.uploader.upload(
            fileToUpload,
            uploadOptions,
            (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
                if (error) {
                    console.error('Cloudinary upload error:', error);
                    resolve({
                        success: false,
                        error: error.message || 'Failed to upload file',
                    });
                } else if (result) {
                    resolve({
                        success: true,
                        public_id: result.public_id,
                        secure_url: result.secure_url,
                    });
                } else {
                    resolve({
                        success: false,
                        error: 'Unknown upload error',
                    });
                }
            }
        );
    });
};

/**
 * Upload profile picture with optimizations
 */
export const uploadProfilePicture = async (
    fileData: string, // Change to take data URI
    userId: string
): Promise<UploadResult> => {
    return uploadToCloudinary(fileData, `dayflow-hrms/profile-pictures/${userId}`, {
        width: 300,
        height: 300,
        crop: 'fill',
        format: 'webp',
    });
};

/**
 * Upload document (PDF, etc.)
 */
export const uploadDocument = async (
    fileData: string | Buffer,
    folder: string = 'dayflow-hrms/documents'
): Promise<UploadResult> => {
    return uploadToCloudinary(fileData, folder, {
        resource_type: 'auto', // Changed from 'raw' to 'auto' to support images as documents
    });
};

// =====================================
// DELETE FUNCTIONS
// =====================================

/**
 * Delete file from Cloudinary
 * 
 * @param publicId - Public ID of the file to delete
 * @returns Delete result
 * 
 * @example
 * await deleteFromCloudinary('dayflow-hrms/profile-pictures/abc123');
 */
export const deleteFromCloudinary = async (publicId: string): Promise<DeleteResult> => {
    return new Promise((resolve) => {
        cloudinary.uploader.destroy(publicId, (error, result) => {
            if (error) {
                console.error('Cloudinary delete error:', error);
                resolve({
                    success: false,
                    error: error.message || 'Failed to delete file',
                });
            } else {
                resolve({
                    success: true,
                    result: result?.result,
                });
            }
        });
    });
};

/**
 * Extract public ID from Cloudinary URL
 * 
 * @param url - Cloudinary URL
 * @returns Public ID or null
 * 
 * @example
 * const publicId = extractPublicId('https://res.cloudinary.com/xxx/image/upload/v123/folder/file.jpg');
 * // Returns: 'folder/file'
 */
export const extractPublicId = (url: string): string | null => {
    if (!url || !url.includes('cloudinary.com')) {
        return null;
    }

    try {
        // Extract path after 'upload/'
        const matches = url.match(/upload\/(?:v\d+\/)?(.+)\.[a-z]+$/);
        if (matches && matches[1]) {
            return matches[1];
        }
        return null;
    } catch {
        return null;
    }
};

/**
 * Delete file from Cloudinary using URL
 */
export const deleteByUrl = async (url: string): Promise<DeleteResult> => {
    const publicId = extractPublicId(url);
    if (!publicId) {
        return {
            success: false,
            error: 'Could not extract public ID from URL',
        };
    }
    return deleteFromCloudinary(publicId);
};

// =====================================
// UTILITY FUNCTIONS
// =====================================

/**
 * Get optimized URL with transformations
 */
export const getOptimizedUrl = (
    publicId: string,
    options: {
        width?: number;
        height?: number;
        crop?: string;
        format?: string;
    } = {}
): string => {
    return cloudinary.url(publicId, {
        width: options.width || 300,
        height: options.height || 300,
        crop: options.crop || 'fill',
        fetch_format: options.format || 'auto',
        quality: 'auto',
    });
};

export default {
    initCloudinary,
    uploadToCloudinary,
    uploadProfilePicture,
    uploadDocument,
    deleteFromCloudinary,
    deleteByUrl,
    extractPublicId,
    getOptimizedUrl,
};
