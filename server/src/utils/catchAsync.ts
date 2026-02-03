import { Request, Response, NextFunction } from 'express';

/**
 * Async handler to catch errors and pass them to the error middleware
 * Wraps async functions to avoid try-catch blocks in controllers
 */
const catchAsync = (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) => {
    return (req: Request, res: Response, next: NextFunction) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

export default catchAsync;
