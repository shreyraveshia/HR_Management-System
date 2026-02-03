/**
 * Express Type Extensions
 * 
 * Extends Express Request interface with custom properties
 */

import { Types } from 'mongoose';

// User interface for authenticated requests
export interface AuthUser {
    _id: Types.ObjectId;
    email: string;
    role: 'admin' | 'hr' | 'manager' | 'employee';
    employeeId: string;
    isActive: boolean;
    isVerified: boolean;
    personalDetails: {
        firstName: string;
        lastName: string;
    };
    jobDetails: {
        department: string;
        designation: string;
    };
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
            file?: Multer.File;
            files?: Multer.File[];
        }

        namespace Multer {
            interface File {
                fieldname: string;
                originalname: string;
                encoding: string;
                mimetype: string;
                size: number;
                destination?: string;
                filename?: string;
                path?: string;
                buffer: Buffer;
            }
        }
    }
}

export { };
