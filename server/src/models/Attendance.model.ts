/**
 * Attendance Model
 * 
 * Tracks daily attendance records for employees with:
 * - Check-in/check-out timestamps
 * - Location tracking (optional)
 * - Automatic work hours calculation
 * - Late detection
 * - Monthly/stats aggregation methods
 */

import mongoose, { Document, Model, Schema, Types } from 'mongoose';

// =====================================
// INTERFACES
// =====================================

/**
 * Location sub-document interface
 */
interface ILocation {
    latitude: number;
    longitude: number;
    address: string;
}

/**
 * Attendance document interface
 */
export interface IAttendance {
    userId: Types.ObjectId;
    date: Date;
    checkIn?: Date;
    checkOut?: Date;
    status: 'present' | 'absent' | 'half-day' | 'leave' | 'holiday';
    workHours?: number;
    location?: ILocation;
    isLate: boolean;
    remarks?: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Attendance stats interface for aggregation results
 */
export interface IAttendanceStats {
    totalDays: number;
    presentDays: number;
    absentDays: number;
    halfDays: number;
    leaveDays: number;
    holidays: number;
    lateDays: number;
    averageWorkHours: number;
}

/**
 * Attendance document type with methods
 */
export interface IAttendanceDocument extends Document, IAttendance {
    calculateWorkHours(): number;
}

/**
 * Attendance model static methods
 */
interface IAttendanceModel extends Model<IAttendanceDocument> {
    /**
     * Get monthly attendance records for a user
     */
    getMonthlyAttendance(
        userId: Types.ObjectId | string,
        month: number,
        year: number
    ): Promise<IAttendanceDocument[]>;

    /**
     * Get attendance statistics for a date range
     */
    getAttendanceStats(
        userId: Types.ObjectId | string,
        startDate: Date,
        endDate: Date
    ): Promise<IAttendanceStats>;
}

// =====================================
// SCHEMA
// =====================================

/**
 * Location sub-schema
 */
const locationSchema = new Schema<ILocation>(
    {
        latitude: {
            type: Number,
            required: true,
            min: -90,
            max: 90,
        },
        longitude: {
            type: Number,
            required: true,
            min: -180,
            max: 180,
        },
        address: {
            type: String,
            trim: true,
            default: '',
        },
    },
    { _id: false }
);

/**
 * Main Attendance schema
 */
const attendanceSchema = new Schema<IAttendanceDocument, IAttendanceModel>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
            index: true,
        },
        date: {
            type: Date,
            required: [true, 'Date is required'],
            index: true,
        },
        checkIn: {
            type: Date,
            default: null,
        },
        checkOut: {
            type: Date,
            default: null,
        },
        status: {
            type: String,
            enum: {
                values: ['present', 'absent', 'half-day', 'leave', 'holiday'],
                message: 'Invalid attendance status',
            },
            default: 'absent',
        },
        workHours: {
            type: Number,
            default: 0,
            min: 0,
            max: 24,
        },
        location: {
            type: locationSchema,
            default: null,
        },
        isLate: {
            type: Boolean,
            default: false,
        },
        remarks: {
            type: String,
            trim: true,
            maxlength: [500, 'Remarks cannot exceed 500 characters'],
            default: '',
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

// Compound unique index - one attendance record per user per day
attendanceSchema.index({ userId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ status: 1 });
attendanceSchema.index({ date: -1 });

// =====================================
// VIRTUAL METHODS
// =====================================

/**
 * Calculate work hours from checkIn and checkOut
 */
attendanceSchema.methods.calculateWorkHours = function (): number {
    if (!this.checkIn || !this.checkOut) {
        return 0;
    }

    const diffMs = this.checkOut.getTime() - this.checkIn.getTime();
    const hours = diffMs / (1000 * 60 * 60);
    return Math.round(hours * 100) / 100; // Round to 2 decimal places
};

// =====================================
// PRE-SAVE HOOKS
// =====================================

attendanceSchema.pre('save', function (next) {
    // Calculate work hours if both checkIn and checkOut exist
    if (this.checkIn && this.checkOut) {
        this.workHours = this.calculateWorkHours();
    }

    // Check if late (after 9:30 AM)
    if (this.checkIn) {
        const checkInTime = new Date(this.checkIn);
        const hours = checkInTime.getHours();
        const minutes = checkInTime.getMinutes();
        // Late if after 9:30 AM (9 * 60 + 30 = 570 minutes)
        this.isLate = hours * 60 + minutes > 570;
    }

    next();
});

// =====================================
// STATIC METHODS
// =====================================

/**
 * Get monthly attendance for a user
 */
attendanceSchema.statics.getMonthlyAttendance = async function (
    userId: Types.ObjectId | string,
    month: number,
    year: number
): Promise<IAttendanceDocument[]> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    return this.find({
        userId: new Types.ObjectId(userId.toString()),
        date: { $gte: startDate, $lte: endDate },
    }).sort({ date: 1 });
};

/**
 * Get attendance statistics for a date range
 */
attendanceSchema.statics.getAttendanceStats = async function (
    userId: Types.ObjectId | string,
    startDate: Date,
    endDate: Date
): Promise<IAttendanceStats> {
    const result = await this.aggregate([
        {
            $match: {
                userId: new Types.ObjectId(userId.toString()),
                date: { $gte: startDate, $lte: endDate },
            },
        },
        {
            $group: {
                _id: null,
                totalDays: { $sum: 1 },
                presentDays: {
                    $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                },
                absentDays: {
                    $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
                },
                halfDays: {
                    $sum: { $cond: [{ $eq: ['$status', 'half-day'] }, 1, 0] },
                },
                leaveDays: {
                    $sum: { $cond: [{ $eq: ['$status', 'leave'] }, 1, 0] },
                },
                holidays: {
                    $sum: { $cond: [{ $eq: ['$status', 'holiday'] }, 1, 0] },
                },
                lateDays: {
                    $sum: { $cond: ['$isLate', 1, 0] },
                },
                totalWorkHours: { $sum: '$workHours' },
            },
        },
        {
            $project: {
                _id: 0,
                totalDays: 1,
                presentDays: 1,
                absentDays: 1,
                halfDays: 1,
                leaveDays: 1,
                holidays: 1,
                lateDays: 1,
                averageWorkHours: {
                    $cond: [
                        { $gt: ['$presentDays', 0] },
                        { $divide: ['$totalWorkHours', '$presentDays'] },
                        0,
                    ],
                },
            },
        },
    ]);

    return (
        result[0] || {
            totalDays: 0,
            presentDays: 0,
            absentDays: 0,
            halfDays: 0,
            leaveDays: 0,
            holidays: 0,
            lateDays: 0,
            averageWorkHours: 0,
        }
    );
};

// =====================================
// EXPORT
// =====================================

const Attendance = mongoose.model<IAttendanceDocument, IAttendanceModel>(
    'Attendance',
    attendanceSchema
);

export default Attendance;
