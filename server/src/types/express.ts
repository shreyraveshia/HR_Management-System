/**
 * Express Types Extension
 * 
 * Extends Express Request to include user property from JWT
 */

import { Request } from 'express';

export interface IUser {
    _id: string;
    email: string;
    role: 'admin' | 'hr' | 'employee';
    name: string;
}

export interface AuthRequest extends Request {
    user?: IUser;
}

export interface JwtPayload {
    id: string;
    email: string;
    role: string;
}
