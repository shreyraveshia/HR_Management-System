
import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import Announcement from '../models/Announcement.model';
import User from '../models/User.model';
import { AuthRequest } from '../middlewares/auth.middleware';
import { sendEmail } from '../utils/sendEmail';
import { logger } from '../middlewares/logger.middleware';

// =====================================
// INTERFACES
// =====================================

interface CreateAnnouncementBody {
    title: string;
    content: string;
    priority?: 'low' | 'medium' | 'high';
    targetDepartment?: string;
}

interface IdParams {
    id: string;
}

// =====================================
// CONTROLLER METHODS
// =====================================

/**
 * @desc    Create a new announcement
 * @route   POST /api/announcements
 * @access  Private (Admin/HR)
 */
export const createAnnouncement = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { title, content, priority, targetDepartment } = req.body as CreateAnnouncementBody;

        // Create announcement
        const announcement = await Announcement.create({
            title,
            content,
            priority,
            targetDepartment,
            author: req.user?._id,
        });

        // Send email notifications asynchronously
        // We don't await this to avoid blocking the response
        (async () => {
            try {
                const query: Record<string, unknown> = { isVerified: true };
                if (targetDepartment) {
                    query['jobDetails.department'] = targetDepartment;
                }

                const users = await User.find(query).select('email personalDetails.firstName');

                const emailPromises = users.map(user =>
                    sendEmail({
                        to: user.email,
                        subject: `📢 New Announcement: ${title}`,
                        html: `
                            <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
                                <h2 style="color: #2563eb;">${title}</h2>
                                <p>Hi ${user.personalDetails.firstName},</p>
                                <p>A new announcement has been posted:</p>
                                <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin: 15px 0;">
                                    ${content}
                                </div>
                                <p style="color: #6b7280; font-size: 12px;">Priority: ${priority || 'medium'}</p>
                                <p>Log in to your dashboard to view more details.</p>
                            </div>
                        `
                    })
                );

                await Promise.allSettled(emailPromises);
                logger.info(`Sent announcement emails to ${users.length} users`);

            } catch (emailError) {
                logger.error('Failed to send announcement emails', { error: emailError });
            }
        })();

        res.status(201).json({
            success: true,
            message: 'Announcement posted successfully',
            announcement,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get all announcements (public/dashboard usage)
 * @route   GET /api/announcements
 * @access  Private
 */
export const getAllAnnouncements = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { limit = '5', page = '1' } = req.query;
        const limitNum = parseInt(limit as string, 10);
        const pageNum = parseInt(page as string, 10);
        const skip = (pageNum - 1) * limitNum;

        // Filter by user's department + global announcements
        const userDepartment = req.user?.jobDetails.department;

        const query = {
            $or: [
                { targetDepartment: null }, // Global
                { targetDepartment: '' }, // Global (empty string case)
                { targetDepartment: userDepartment } // Department specific
            ]
        };

        // If admin, show all
        const finalQuery = req.user?.role === 'admin' ? {} : query;

        const [announcements, total] = await Promise.all([
            Announcement.find(finalQuery)
                .sort({ createdAt: -1 }) // Newest first
                .skip(skip)
                .limit(limitNum)
                .populate('author', 'personalDetails.firstName personalDetails.lastName')
                .lean(),
            Announcement.countDocuments(finalQuery)
        ]);

        res.status(200).json({
            success: true,
            announcements,
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                pages: Math.ceil(total / limitNum)
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete announcement
 * @route   DELETE /api/announcements/:id
 * @access  Private (Admin/HR)
 */
export const deleteAnnouncement = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;

        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({ success: false, message: 'Invalid ID' });
            return;
        }

        const announcement = await Announcement.findById(id);

        if (!announcement) {
            res.status(404).json({ success: false, message: 'Announcement not found' });
            return;
        }

        await announcement.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Announcement deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};
