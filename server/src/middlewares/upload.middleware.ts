/**
 * File Upload Middleware
 * 
 * Multer configuration for file uploads with:
 * - Memory storage (for Cloudinary)
 * - File type filtering
 * - Size limits
 * - Error handling
 */

import { Request } from 'express';
import multer, { FileFilterCallback, MulterError } from 'multer';

// =====================================
// TYPES
// =====================================

/**
 * Allowed MIME types for different file categories
 */
const ALLOWED_IMAGE_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
];

const ALLOWED_DOCUMENT_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const ALLOWED_ALL_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOCUMENT_TYPES];

// =====================================
// FILE FILTER FUNCTIONS
// =====================================

/**
 * Filter for image files only
 */
const imageFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
): void => {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname) as unknown as Error
        );
    }
};

/**
 * Filter for document files only (PDF, Word, Excel)
 */
const documentFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
): void => {
    if (ALLOWED_DOCUMENT_TYPES.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname) as unknown as Error
        );
    }
};

/**
 * Filter for both images and documents
 */
const imageAndDocumentFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
): void => {
    if (ALLOWED_ALL_TYPES.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname) as unknown as Error
        );
    }
};

// =====================================
// STORAGE CONFIGURATION
// =====================================

/**
 * Memory storage configuration
 * Files are stored in memory as Buffer objects
 * Ideal for uploading to cloud storage (Cloudinary)
 */
const memoryStorage = multer.memoryStorage();

// =====================================
// MULTER CONFIGURATIONS
// =====================================

/**
 * Base Multer configuration
 */
const createMulterConfig = (
    fileFilter: (
        req: Request,
        file: Express.Multer.File,
        cb: FileFilterCallback
    ) => void,
    maxFileSize: number = 5 * 1024 * 1024 // 5MB default
) => {
    return multer({
        storage: memoryStorage,
        fileFilter,
        limits: {
            fileSize: maxFileSize,
            files: 5, // Max 5 files per request
        },
    });
};

// =====================================
// UPLOAD MIDDLEWARES
// =====================================

/**
 * Upload profile picture (single image, max 5MB)
 * 
 * Usage: router.post('/profile', uploadProfilePicture, controller)
 * Access file: req.file
 */
export const uploadProfilePicture = createMulterConfig(imageFilter, 5 * 1024 * 1024).single(
    'profilePicture'
);

/**
 * Upload multiple documents (max 5 files, 10MB each)
 * 
 * Usage: router.post('/documents', uploadDocuments, controller)
 * Access files: req.files
 */
export const uploadDocuments = createMulterConfig(
    imageAndDocumentFilter,
    10 * 1024 * 1024
).array('documents', 5);

/**
 * Upload single leave attachment (image or PDF, max 5MB)
 * 
 * Usage: router.post('/leave', uploadLeaveAttachment, controller)
 * Access file: req.file
 */
export const uploadLeaveAttachment = createMulterConfig(
    imageAndDocumentFilter,
    5 * 1024 * 1024
).single('attachment');

/**
 * Upload multiple leave attachments (max 3 files)
 * 
 * Usage: router.post('/leave', uploadLeaveAttachments, controller)
 * Access files: req.files
 */
export const uploadLeaveAttachments = createMulterConfig(
    imageAndDocumentFilter,
    5 * 1024 * 1024
).array('attachments', 3);

/**
 * Upload single resume/CV (PDF only, max 5MB)
 * 
 * Usage: router.post('/resume', uploadResume, controller)
 * Access file: req.file
 */
export const uploadResume = createMulterConfig(documentFilter, 5 * 1024 * 1024).single(
    'resume'
);

/**
 * Upload multiple documents (ID Proof, Certificates)
 */
export const uploadUserDocumentsMiddleware = createMulterConfig(imageAndDocumentFilter, 10 * 1024 * 1024).fields([
    { name: 'idProof', maxCount: 1 },
    { name: 'certificates', maxCount: 10 },
]);

// =====================================
// CUSTOM UPLOAD CREATOR
// =====================================

/**
 * Create custom upload middleware
 * 
 * @param fieldName - Form field name for the file
 * @param type - 'image' | 'document' | 'both'
 * @param maxSize - Max file size in bytes
 * @param maxFiles - Max number of files (for array uploads)
 * 
 * @example
 * const uploadAvatar = createUpload('avatar', 'image', 2 * 1024 * 1024);
 * router.post('/avatar', uploadAvatar.single(), handler);
 */
export const createUpload = (
    fieldName: string,
    type: 'image' | 'document' | 'both' = 'both',
    maxSize: number = 5 * 1024 * 1024,
    maxFiles: number = 1
) => {
    const filter =
        type === 'image'
            ? imageFilter
            : type === 'document'
                ? documentFilter
                : imageAndDocumentFilter;

    const upload = createMulterConfig(filter, maxSize);

    return {
        single: () => upload.single(fieldName),
        array: (count?: number) => upload.array(fieldName, count || maxFiles),
        fields: (fields: multer.Field[]) => upload.fields(fields),
    };
};

// =====================================
// ERROR HANDLING HELPER
// =====================================

/**
 * Get user-friendly error message for Multer errors
 */
export const getMulterErrorMessage = (error: MulterError): string => {
    switch (error.code) {
        case 'LIMIT_FILE_SIZE':
            return 'File size too large. Maximum allowed size is 5MB.';
        case 'LIMIT_FILE_COUNT':
            return 'Too many files uploaded. Maximum allowed is 5 files.';
        case 'LIMIT_UNEXPECTED_FILE':
            return `Invalid file type for field: ${error.field}. Only images (JPG, PNG, WebP) and documents (PDF, Word, Excel) are allowed.`;
        case 'LIMIT_PART_COUNT':
            return 'Too many parts in the form data.';
        case 'LIMIT_FIELD_KEY':
            return 'Field name too long.';
        case 'LIMIT_FIELD_VALUE':
            return 'Field value too long.';
        case 'LIMIT_FIELD_COUNT':
            return 'Too many fields in the form data.';
        default:
            return 'An error occurred during file upload.';
    }
};

// =====================================
// FILE UTILITY FUNCTIONS
// =====================================

/**
 * Convert file buffer to base64 data URI for Cloudinary upload
 */
export const fileToDataUri = (file: Express.Multer.File): string => {
    const base64 = file.buffer.toString('base64');
    return `data:${file.mimetype};base64,${base64}`;
};

/**
 * Get file extension from mimetype
 */
export const getFileExtension = (mimetype: string): string => {
    const extensions: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'application/pdf': 'pdf',
        'application/msword': 'doc',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
        'application/vnd.ms-excel': 'xls',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    };
    return extensions[mimetype] || 'bin';
};

export default {
    uploadProfilePicture,
    uploadDocuments,
    uploadLeaveAttachment,
    uploadLeaveAttachments,
    uploadResume,
    createUpload,
    getMulterErrorMessage,
    fileToDataUri,
    getFileExtension,
};
