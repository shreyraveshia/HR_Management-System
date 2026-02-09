/**
 * User Controller
 * 
 * Handles user management operations for Admin/HR:
 * - CRUD operations
 * - Profile picture upload
 * - Department-based queries
 * - User statistics
 * - Leave balance management
 */

import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import User from '../models/User.model';
import Attendance from '../models/Attendance.model';
import Leave from '../models/Leave.model';
import Salary from '../models/Salary.model';
import { AuthRequest } from '../middlewares/auth.middleware';
import { uploadToCloudinary, uploadDocument, deleteByUrl, uploadProfilePicture as uploadToCloudinaryProfile } from '../utils/cloudinary';
import { fileToDataUri } from '../middlewares/upload.middleware';
import { logger } from '../middlewares/logger.middleware';

// =====================================
// INTERFACES
// =====================================

interface IdParams {
    id: string;
}

interface DepartmentParams {
    department: string;
}

interface QueryParams {
    page?: string;
    limit?: string;
    search?: string;
    department?: string;
    role?: string;
    status?: string;
    sortBy?: string;
    order?: 'asc' | 'desc';
}

interface PaginationResult {
    total: number;
    page: number;
    pages: number;
    limit: number;
    hasNext: boolean;
    hasPrev: boolean;
}

// =====================================
// HELPER FUNCTIONS
// =====================================

/**
 * Build search query for users
 */
const buildSearchQuery = (params: QueryParams): Record<string, unknown> => {
    const query: Record<string, unknown> = {};

    // Search by name, email, or employeeId
    if (params.search) {
        const searchRegex = new RegExp(params.search, 'i');
        query.$or = [
            { 'personalDetails.firstName': searchRegex },
            { 'personalDetails.lastName': searchRegex },
            { email: searchRegex },
            { employeeId: searchRegex },
        ];
    }

    // Filter by department
    if (params.department) {
        query['jobDetails.department'] = params.department;
    }

    // Filter by role
    if (params.role) {
        query.role = params.role;
    }

    // Filter by status (active/inactive)
    if (params.status) {
        query.isActive = params.status === 'active';
    }

    return query;
};

// =====================================
// CONTROLLERS
// =====================================

/**
 * @desc    Get all users with pagination and filters
 * @route   GET /api/users
 * @access  Private (Admin/HR)
 */
export const getAllUsers = async (
    req: Request<object, object, object, QueryParams>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const {
            page = '1',
            limit = '10',
            search,
            department,
            role,
            status,
            sortBy = 'createdAt',
            order = 'desc',
        } = req.query;

        const pageNum = Math.max(1, parseInt(page, 10));
        const limitNum = Math.min(1000, Math.max(1, parseInt(limit, 10)));
        const skip = (pageNum - 1) * limitNum;

        // Build query
        const query = buildSearchQuery({ search, department, role, status });

        // Build sort
        const sortOrder = order === 'asc' ? 1 : -1;
        const sort: Record<string, 1 | -1> = { [sortBy]: sortOrder };

        // Execute query with pagination
        const [users, total] = await Promise.all([
            User.find(query)
                .select('-password -verificationToken -resetPasswordToken -resetPasswordExpire')
                .sort(sort)
                .skip(skip)
                .limit(limitNum)
                .populate('jobDetails.reportingManager', 'personalDetails.firstName personalDetails.lastName employeeId')
                .lean(),
            User.countDocuments(query),
        ]);

        const totalPages = Math.ceil(total / limitNum);

        const pagination: PaginationResult = {
            total,
            page: pageNum,
            pages: totalPages,
            limit: limitNum,
            hasNext: pageNum < totalPages,
            hasPrev: pageNum > 1,
        };

        logger.info('Users fetched', { count: users.length, page: pageNum });

        res.status(200).json({
            success: true,
            users,
            pagination,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get user by ID
 * @route   GET /api/users/:id
 * @access  Private
 */
export const getUserById = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const requestingUser = req.user;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Check permission: Admin/HR can view anyone, users can view only self
        const isAdminOrHR = requestingUser?.role === 'admin' || requestingUser?.role === 'hr';
        const isSelf = requestingUser?._id.toString() === id;

        if (!isAdminOrHR && !isSelf) {
            res.status(403).json({
                success: false,
                message: 'You can only view your own profile',
            });
            return;
        }

        const user = await User.findById(id)
            .select('-password -verificationToken -resetPasswordToken -resetPasswordExpire')
            .populate('jobDetails.reportingManager', 'personalDetails.firstName personalDetails.lastName employeeId designation');

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Get current month stats
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        const [attendanceStats, pendingLeaves] = await Promise.all([
            Attendance.getAttendanceStats(user._id, monthStart, monthEnd),
            Leave.countDocuments({ userId: user._id, status: 'pending' }),
        ]);

        res.status(200).json({
            success: true,
            user: {
                ...user.toObject(),
                stats: {
                    attendance: attendanceStats,
                    pendingLeaveRequests: pendingLeaves,
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update user
 * @route   PUT /api/users/:id
 * @access  Private (Admin/HR)
 */
export const updateUser = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const updates = req.body;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Restricted fields that cannot be updated
        const restrictedFields = ['password', 'email', 'verificationToken', 'resetPasswordToken', 'resetPasswordExpire'];
        for (const field of restrictedFields) {
            if (updates[field]) {
                delete updates[field];
            }
        }

        // Check if employeeId is being updated and validate uniqueness
        if (updates.employeeId) {
            const existingUser = await User.findOne({
                employeeId: updates.employeeId,
                _id: { $ne: new Types.ObjectId(id) },
            });

            if (existingUser) {
                res.status(400).json({
                    success: false,
                    message: 'Employee ID already in use',
                });
                return;
            }
        }

        const user = await User.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        ).select('-password -verificationToken -resetPasswordToken -resetPasswordExpire');

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        logger.info('User updated', { userId: id, updatedBy: req.user?._id });

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            user,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete user (soft delete)
 * @route   DELETE /api/users/:id
 * @access  Private (Admin only)
 */
export const deleteUser = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Prevent self-deletion
        if (req.user?._id.toString() === id) {
            res.status(400).json({
                success: false,
                message: 'You cannot delete your own account',
            });
            return;
        }

        // Soft delete - set isActive to false
        const user = await User.findByIdAndUpdate(
            id,
            { isActive: false },
            { new: true }
        ).select('employeeId email personalDetails.firstName personalDetails.lastName');

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        logger.warn('User deleted (soft)', { userId: id, deletedBy: req.user?._id });

        res.status(200).json({
            success: true,
            message: 'User deleted successfully',
            user: {
                id: user._id,
                employeeId: user.employeeId,
                name: `${user.personalDetails.firstName} ${user.personalDetails.lastName}`,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Upload profile picture
 * @route   POST /api/users/:id/profile-picture
 * @access  Private (self or Admin)
 */
export const uploadUserProfilePicture = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const requestingUser = req.user;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Check permission
        const isAdmin = requestingUser?.role === 'admin';
        const isSelf = requestingUser?._id.toString() === id;

        if (!isAdmin && !isSelf) {
            res.status(403).json({
                success: false,
                message: 'You can only update your own profile picture',
            });
            return;
        }

        // Check if file exists
        if (!req.file) {
            res.status(400).json({
                success: false,
                message: 'Please upload an image file',
            });
            return;
        }

        const user = await User.findById(id);

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Delete old profile picture from Cloudinary
        if (user.profilePicture && user.profilePicture.includes('cloudinary.com')) {
            await deleteByUrl(user.profilePicture);
        }

        // Upload new profile picture
        const dataUri = fileToDataUri(req.file);
        const uploadResult = await uploadToCloudinaryProfile(dataUri, id);

        if (!uploadResult.success) {
            res.status(500).json({
                success: false,
                message: 'Failed to upload image',
                error: uploadResult.error,
            });
            return;
        }

        // Update user
        user.profilePicture = uploadResult.secure_url!;
        await user.save({ validateBeforeSave: false });

        logger.info('Profile picture updated', { userId: id });

        res.status(200).json({
            success: true,
            message: 'Profile picture updated successfully',
            profilePicture: user.profilePicture,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get employees by department
 * @route   GET /api/users/department/:department
 * @access  Private
 */
export const getEmployeesByDepartment = async (
    req: Request<DepartmentParams>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { department } = req.params;

        const employees = await User.find({
            'jobDetails.department': department,
            isActive: true,
        })
            .select('employeeId personalDetails.firstName personalDetails.lastName email profilePicture jobDetails.designation jobDetails.joiningDate')
            .sort({ 'personalDetails.firstName': 1 })
            .lean();

        res.status(200).json({
            success: true,
            count: employees.length,
            employees,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get user statistics
 * @route   GET /api/users/:id/stats
 * @access  Private
 */
export const getUserStats = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const requestingUser = req.user;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Check permission
        const isAdminOrHR = requestingUser?.role === 'admin' || requestingUser?.role === 'hr';
        const isSelf = requestingUser?._id.toString() === id;

        if (!isAdminOrHR && !isSelf) {
            res.status(403).json({
                success: false,
                message: 'You can only view your own statistics',
            });
            return;
        }

        const user = await User.findById(id).select('leaveBalance');

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Get current month dates
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        // Get stats
        const [attendanceStats, pendingLeaves, leaveBalance, currentMonthSalary] = await Promise.all([
            Attendance.getAttendanceStats(id, monthStart, monthEnd),
            Leave.countDocuments({ userId: id, status: 'pending' }),
            Leave.getUserLeaveBalance(id),
            isAdminOrHR || isSelf
                ? Salary.findOne({ userId: id, month: now.getMonth() + 1, year: now.getFullYear() })
                    .select('grossSalary netSalary paymentStatus')
                : null,
        ]);

        res.status(200).json({
            success: true,
            stats: {
                attendance: {
                    ...attendanceStats,
                    month: now.toLocaleString('default', { month: 'long' }),
                    year: now.getFullYear(),
                },
                leaveBalance,
                pendingLeaveRequests: pendingLeaves,
                salary: currentMonthSalary
                    ? {
                        gross: currentMonthSalary.grossSalary,
                        net: currentMonthSalary.netSalary,
                        status: currentMonthSalary.paymentStatus,
                    }
                    : null,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update user leave balance
 * @route   PUT /api/users/:id/leave-balance
 * @access  Private (Admin/HR)
 */
export const updateLeaveBalance = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { paid, sick, casual, unpaid } = req.body;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Validate values
        const updates: Record<string, number> = {};

        if (paid !== undefined) {
            if (paid < 0) {
                res.status(400).json({
                    success: false,
                    message: 'Paid leave balance cannot be negative',
                });
                return;
            }
            updates['leaveBalance.paid'] = paid;
        }

        if (sick !== undefined) {
            if (sick < 0) {
                res.status(400).json({
                    success: false,
                    message: 'Sick leave balance cannot be negative',
                });
                return;
            }
            updates['leaveBalance.sick'] = sick;
        }

        if (casual !== undefined) {
            if (casual < 0) {
                res.status(400).json({
                    success: false,
                    message: 'Casual leave balance cannot be negative',
                });
                return;
            }
            updates['leaveBalance.casual'] = casual;
        }

        if (unpaid !== undefined) {
            if (unpaid < 0) {
                res.status(400).json({
                    success: false,
                    message: 'Unpaid leave balance cannot be negative',
                });
                return;
            }
            updates['leaveBalance.unpaid'] = unpaid;
        }

        if (Object.keys(updates).length === 0) {
            res.status(400).json({
                success: false,
                message: 'Please provide at least one leave balance to update',
            });
            return;
        }

        const user = await User.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        ).select('employeeId personalDetails.firstName personalDetails.lastName leaveBalance');

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        logger.info('Leave balance updated', { userId: id, updatedBy: req.user?._id, updates });

        res.status(200).json({
            success: true,
            message: 'Leave balance updated successfully',
            user: {
                id: user._id,
                employeeId: user.employeeId,
                name: `${user.personalDetails.firstName} ${user.personalDetails.lastName}`,
                leaveBalance: user.leaveBalance,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Upload user documents (ID Proof, Certificates)
 * @route   POST /api/users/:id/documents
 * @access  Private (self or Admin)
 */
export const uploadUserDocuments = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const requestingUser = req.user;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Check permission
        const isAdmin = requestingUser?.role === 'admin' || requestingUser?.role === 'hr';
        const isSelf = requestingUser?._id.toString() === id;

        if (!isAdmin && !isSelf) {
            res.status(403).json({
                success: false,
                message: 'You do not have permission to upload documents for this user',
            });
            return;
        }

        const user = await User.findById(id);
        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Ensure documents object exists (for old users)
        if (!user.documents) {
            user.documents = { idProof: '', certificates: [] };
        }

        const files = req.files as { [fieldname: string]: Express.Multer.File[] };

        if (!files || Object.keys(files).length === 0) {
            res.status(400).json({
                success: false,
                message: 'No files were uploaded',
            });
            return;
        }

        // Handle ID Proof
        if (files['idProof'] && files['idProof'][0]) {
            // Delete old ID proof if exists
            if (user.documents?.idProof && user.documents.idProof.includes('cloudinary.com')) {
                await deleteByUrl(user.documents.idProof);
            }

            const dataUri = fileToDataUri(files['idProof'][0]);
            const uploadResult = await uploadDocument(dataUri, `dayflow/documents/${id}/id-proof`);

            if (!uploadResult.success) {
                res.status(500).json({
                    success: false,
                    message: `Failed to upload ID proof: ${uploadResult.error}`,
                });
                return;
            }

            user.documents.idProof = uploadResult.secure_url!;
        }

        // Handle Certificates
        if (files['certificates'] && files['certificates'].length > 0) {
            const uploadPromises = files['certificates'].map(file => {
                const dataUri = fileToDataUri(file);
                return uploadDocument(dataUri, `dayflow/documents/${id}/certificates`);
            });
            const results = await Promise.all(uploadPromises);

            const failedUploads = results.filter(res => !res.success);
            if (failedUploads.length > 0) {
                res.status(500).json({
                    success: false,
                    message: `Failed to upload ${failedUploads.length} certificate(s): ${failedUploads[0].error}`,
                });
                return;
            }

            const newCertUrls = results
                .map(res => res.secure_url!);

            user.documents.certificates = [...(user.documents.certificates || []), ...newCertUrls];
        }

        await user.save({ validateBeforeSave: false });

        logger.info('User documents updated', { userId: id });

        res.status(200).json({
            success: true,
            message: 'Documents uploaded successfully',
            documents: user.documents,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a user document (ID Proof or Certificate)
 * 
 * @route   DELETE /api/users/:id/documents
 * @access  Private (Self or Admin)
 */
export const deleteUserDocument = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { type, url } = req.body;
        const requestingUser = req.user;

        if (!type || !url) {
            res.status(400).json({
                success: false,
                message: 'Document type and URL are required',
            });
            return;
        }

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Check permission
        const isAdmin = requestingUser?.role === 'admin';
        const isSelf = requestingUser?._id.toString() === id;

        if (!isAdmin && !isSelf) {
            res.status(403).json({
                success: false,
                message: 'You can only delete your own documents',
            });
            return;
        }

        const user = await User.findById(id);
        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Delete from Cloudinary
        const deleteResult = await deleteByUrl(url);
        if (!deleteResult.success) {
            res.status(500).json({
                success: false,
                message: `Failed to delete from Cloudinary: ${deleteResult.error}`,
            });
            return;
        }

        // Update User record
        if (type === 'idProof') {
            if (user.documents.idProof === url) {
                user.documents.idProof = '';
            } else {
                res.status(400).json({
                    success: false,
                    message: 'URL does not match current ID Proof',
                });
                return;
            }
        } else if (type === 'certificate') {
            const initialCount = user.documents.certificates.length;
            user.documents.certificates = user.documents.certificates.filter(c => c !== url);

            if (user.documents.certificates.length === initialCount) {
                res.status(400).json({
                    success: false,
                    message: 'URL not found in certificates',
                });
                return;
            }
        } else {
            res.status(400).json({
                success: false,
                message: 'Invalid document type. Use "idProof" or "certificate"',
            });
            return;
        }

        await user.save({ validateBeforeSave: false });

        res.status(200).json({
            success: true,
            message: 'Document deleted successfully',
            documents: user.documents,
        });
    } catch (error) {
        next(error);
    }
};

export default {
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    uploadUserProfilePicture,
    uploadUserDocuments,
    getEmployeesByDepartment,
    getUserStats,
    updateLeaveBalance,
    deleteUserDocument,
};
