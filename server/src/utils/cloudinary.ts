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
 * Upload file buffer to Cloudinary
 * 
 * @param fileBuffer - File buffer from multer memory storage
 * @param folder - Destination folder in Cloudinary
 * @param options - Additional upload options
 * @returns Upload result with public_id and secure_url
 * 
 * @example
 * const result = await uploadToCloudinary(
 *   req.file.buffer,
 *   'dayflow-hrms/profile-pictures',
 *   { width: 200, height: 200, crop: 'fill' }
 * );
 */
export const uploadToCloudinary = async (
    fileBuffer: Buffer,
    folder: string = 'dayflow-hrms',
    options: {
        width?: number;
        height?: number;
        crop?: string;
        format?: string;
        transformation?: object[];
    } = {}
): Promise<UploadResult> => {
    return new Promise((resolve) => {
        // Convert buffer to base64
        const base64String = fileBuffer.toString('base64');
        const dataUri = `data:image/jpeg;base64,${base64String}`;

        // Upload options
        const uploadOptions: Record<string, unknown> = {
            folder,
            resource_type: 'auto',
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
                    fetch_format: 'auto',
                },
            ];
        }

        cloudinary.uploader.upload(
            dataUri,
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
    fileBuffer: Buffer,
    userId: string
): Promise<UploadResult> => {
    return uploadToCloudinary(fileBuffer, 'dayflow-hrms/profile-pictures', {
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
    fileBuffer: Buffer,
    folder: string = 'dayflow-hrms/documents'
): Promise<UploadResult> => {
    return new Promise((resolve) => {
        const base64String = fileBuffer.toString('base64');
        const dataUri = `data:application/pdf;base64,${base64String}`;

        cloudinary.uploader.upload(
            dataUri,
            {
                folder,
                resource_type: 'raw',
            },
            (error, result) => {
                if (error) {
                    resolve({
                        success: false,
                        error: error.message || 'Failed to upload document',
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
