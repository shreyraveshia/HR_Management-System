/**
 * Leave Model
 * 
 * Manages employee leave requests with:
 * - Multiple leave types (paid, sick, casual, unpaid)
 * - Approval workflow
 * - Auto-calculation of total days
 * - Leave balance tracking
 */

import mongoose, { Document, Model, Schema, Types } from 'mongoose';

// =====================================
// INTERFACES
// =====================================

/**
 * Leave document interface
 */
export interface ILeave {
    userId: Types.ObjectId;
    leaveType: 'paid' | 'sick' | 'casual' | 'unpaid';
    startDate: Date;
    endDate: Date;
    totalDays: number;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    appliedOn: Date;
    reviewedOn?: Date;
    reviewedBy?: Types.ObjectId;
    adminComments?: string;
    attachments?: string[];
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Leave balance interface
 */
export interface ILeaveBalance {
    paid: { total: number; used: number; remaining: number };
    sick: { total: number; used: number; remaining: number };
    casual: { total: number; used: number; remaining: number };
    unpaid: { used: number };
}

/**
 * Leave instance methods
 */
interface ILeaveMethods {
    /**
     * Approve the leave request
     */
    approve(adminId: Types.ObjectId | string, comments?: string): Promise<ILeaveDocument>;

    /**
     * Reject the leave request
     */
    reject(adminId: Types.ObjectId | string, comments?: string): Promise<ILeaveDocument>;
}

/**
 * Leave document type with methods
 */
export interface ILeaveDocument extends Document, ILeave, ILeaveMethods { }

/**
 * Leave model static methods
 */
interface ILeaveModel extends Model<ILeaveDocument, object, ILeaveMethods> {
    /**
     * Get all pending leave requests
     */
    getPendingLeaves(): Promise<ILeaveDocument[]>;

    /**
     * Get leave balance for a user
     */
    getUserLeaveBalance(userId: Types.ObjectId | string): Promise<ILeaveBalance>;

    /**
     * Get leaves for a user within date range
     */
    getUserLeaves(
        userId: Types.ObjectId | string,
        startDate?: Date,
        endDate?: Date
    ): Promise<ILeaveDocument[]>;
}

// =====================================
// SCHEMA
// =====================================

const leaveSchema = new Schema<ILeaveDocument, ILeaveModel, ILeaveMethods>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
            index: true,
        },
        leaveType: {
            type: String,
            enum: {
                values: ['paid', 'sick', 'casual', 'unpaid'],
                message: 'Leave type must be paid, sick, casual, or unpaid',
            },
            required: [true, 'Leave type is required'],
        },
        startDate: {
            type: Date,
            required: [true, 'Start date is required'],
        },
        endDate: {
            type: Date,
            required: [true, 'End date is required'],
            validate: {
                validator: function (this: ILeaveDocument, value: Date) {
                    return value >= this.startDate;
                },
                message: 'End date must be greater than or equal to start date',
            },
        },
        totalDays: {
            type: Number,
            default: 1,
            min: [0.5, 'Minimum leave is half day'],
        },
        reason: {
            type: String,
            required: [true, 'Reason is required'],
            trim: true,
            minlength: [10, 'Reason must be at least 10 characters'],
            maxlength: [500, 'Reason cannot exceed 500 characters'],
        },
        status: {
            type: String,
            enum: {
                values: ['pending', 'approved', 'rejected'],
                message: 'Invalid leave status',
            },
            default: 'pending',
            index: true,
        },
        appliedOn: {
            type: Date,
            default: Date.now,
        },
        reviewedOn: {
            type: Date,
            default: null,
        },
        reviewedBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            default: null,
        },
        adminComments: {
            type: String,
            trim: true,
            maxlength: [500, 'Comments cannot exceed 500 characters'],
            default: '',
        },
        attachments: {
            type: [String],
            default: [],
            validate: {
                validator: function (v: string[]) {
                    return v.length <= 5;
                },
                message: 'Maximum 5 attachments allowed',
            },
        },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// =====================================
// INDEXES
// =====================================

leaveSchema.index({ userId: 1, status: 1 });
leaveSchema.index({ startDate: 1, endDate: 1 });
leaveSchema.index({ appliedOn: -1 });

// =====================================
// PRE-SAVE HOOKS
// =====================================

/**
 * Calculate total days before saving
 */
leaveSchema.pre('save', function () {
    if (this.isModified('startDate') || this.isModified('endDate')) {
        const start = new Date(this.startDate);
        const end = new Date(this.endDate);

        // Calculate difference in days (inclusive)
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

        this.totalDays = diffDays;
    }
});

// =====================================
// INSTANCE METHODS
// =====================================

/**
 * Approve the leave request
 */
leaveSchema.methods.approve = async function (
    adminId: Types.ObjectId | string,
    comments?: string
): Promise<ILeaveDocument> {
    this.status = 'approved';
    this.reviewedOn = new Date();
    this.reviewedBy = new Types.ObjectId(adminId.toString());
    if (comments) {
        this.adminComments = comments;
    }
    return this.save();
};

/**
 * Reject the leave request
 */
leaveSchema.methods.reject = async function (
    adminId: Types.ObjectId | string,
    comments?: string
): Promise<ILeaveDocument> {
    this.status = 'rejected';
    this.reviewedOn = new Date();
    this.reviewedBy = new Types.ObjectId(adminId.toString());
    if (comments) {
        this.adminComments = comments;
    }
    return this.save();
};

// =====================================
// STATIC METHODS
// =====================================

/**
 * Get all pending leave requests
 */
leaveSchema.statics.getPendingLeaves = async function (): Promise<ILeaveDocument[]> {
    return this.find({ status: 'pending' })
        .populate('userId', 'personalDetails.firstName personalDetails.lastName employeeId jobDetails.department')
        .sort({ appliedOn: -1 });
};

/**
 * Get user leaves within date range
 */
leaveSchema.statics.getUserLeaves = async function (
    userId: Types.ObjectId | string,
    startDate?: Date,
    endDate?: Date
): Promise<ILeaveDocument[]> {
    const query: Record<string, unknown> = {
        userId: new Types.ObjectId(userId.toString()),
    };

    if (startDate && endDate) {
        query.startDate = { $gte: startDate };
        query.endDate = { $lte: endDate };
    }

    return this.find(query).sort({ startDate: -1 });
};

/**
 * Calculate user leave balance
 */
leaveSchema.statics.getUserLeaveBalance = async function (
    userId: Types.ObjectId | string
): Promise<ILeaveBalance> {
    // Get user's initial balance from User model
    const User = mongoose.model('User');
    const user = await User.findById(userId).select('leaveBalance');

    if (!user) {
        throw new Error('User not found');
    }

    const initialBalance = user.leaveBalance;

    // Calculate used leaves (approved only)
    const currentYear = new Date().getFullYear();
    const yearStart = new Date(currentYear, 0, 1);
    const yearEnd = new Date(currentYear, 11, 31, 23, 59, 59, 999);

    const usedLeaves = await this.aggregate([
        {
            $match: {
                userId: new Types.ObjectId(userId.toString()),
                status: 'approved',
                startDate: { $gte: yearStart, $lte: yearEnd },
            },
        },
        {
            $group: {
                _id: '$leaveType',
                totalDays: { $sum: '$totalDays' },
            },
        },
    ]);

    // Build balance object
    const usedMap: Record<string, number> = {};
    usedLeaves.forEach((item) => {
        usedMap[item._id] = item.totalDays;
    });

    return {
        paid: {
            total: initialBalance.paid,
            used: usedMap['paid'] || 0,
            remaining: initialBalance.paid - (usedMap['paid'] || 0),
        },
        sick: {
            total: initialBalance.sick,
            used: usedMap['sick'] || 0,
            remaining: initialBalance.sick - (usedMap['sick'] || 0),
        },
        casual: {
            total: initialBalance.casual,
            used: usedMap['casual'] || 0,
            remaining: initialBalance.casual - (usedMap['casual'] || 0),
        },
        unpaid: {
            used: usedMap['unpaid'] || 0,
        },
    };
};

// =====================================
// EXPORT
// =====================================

const Leave = mongoose.model<ILeaveDocument, ILeaveModel>('Leave', leaveSchema);

export default Leave;
