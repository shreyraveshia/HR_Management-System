/**
 * Socket.io Initialization
 * 
 * Sets up Socket.io event handlers and room management
 */

import { Server, Socket } from 'socket.io';
import { logger } from '../middlewares/logger.middleware';
import { joinUserRooms, leaveUserRooms } from './events';

/**
 * Initialize Socket.io handlers
 */
export const initializeSocket = (io: Server): void => {
    io.on('connection', (socket: Socket) => {
        logger.info(`✅ Socket connected: ${socket.id}`);

        // Join user room
        socket.on('join', (userId: string) => {
            if (userId) {
                socket.join(`user_${userId}`);
                logger.info(`User ${userId} joined their room`);
            }
        });

        // Join admin room
        socket.on('join-admin', () => {
            socket.join('admins');
            logger.info('Admin joined admins room');
        });

        // Handle disconnect
        socket.on('disconnect', (reason) => {
            logger.info(`❌ Socket disconnected: ${socket.id}, reason: ${reason}`);
        });

        // Handle errors
        socket.on('error', (error) => {
            logger.error(`Socket error on ${socket.id}:`, { error: error instanceof Error ? error.message : String(error) });
        });
    });

    logger.info('Socket.io initialized');
};

export default initializeSocket;
