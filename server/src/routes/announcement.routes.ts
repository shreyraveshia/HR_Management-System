
import express from 'express';
import {
    createAnnouncement,
    getAllAnnouncements,
    deleteAnnouncement,
} from '../controllers/announcement.controller';
import { isAuthenticated, authorizeRoles } from '../middlewares/auth.middleware';

const router = express.Router();

// Public (authenticated) - Get all announcements
router.get('/', isAuthenticated, getAllAnnouncements);

// Admin/HR only - Create announcement
router.post(
    '/',
    isAuthenticated,
    authorizeRoles('admin', 'hr'),
    createAnnouncement
);

// Admin/HR only - Delete announcement
router.delete(
    '/:id',
    isAuthenticated,
    authorizeRoles('admin', 'hr'),
    deleteAnnouncement
);

export default router;
