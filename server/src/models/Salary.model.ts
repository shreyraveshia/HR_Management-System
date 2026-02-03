/**
 * Salary Model
 * 
 * Manages employee salary records with:
 * - Salary components (basic, allowances)
 * - Deductions (PF, tax, etc.)
 * - Auto-calculation of gross/net salary
 * - Payment tracking
 * - Yearly reports
 */

import mongoose, { Document, Model, Schema, Types } from 'mongoose';

// =====================================
// INTERFACES
// =====================================

/**
 * Salary components interface
 */
interface ISalaryComponents {
    basicSalary: number;
    houseRentAllowance: number;
    medicalAllowance: number;
    transportAllowance: number;
    otherAllowances: number;
}

/**
 * Deductions interface
 */
interface IDeductions {
    providentFund: number;
    professionalTax: number;
    incomeTax: number;
    otherDeductions: number;
}

/**
 * Attendance details interface
 */
interface IAttendanceDetails {
    totalWorkingDays: number;
    presentDays: number;
    absentDays: number;
    paidLeaveDays: number;
    unpaidLeaveDays: number;
}

/**
 * Salary document interface
 */
export interface ISalary {
    userId: Types.ObjectId;
    month: number;
    year: number;
    components: ISalaryComponents;
    deductions: IDeductions;
    grossSalary: number;
    netSalary: number;
    attendanceDetails: IAttendanceDetails;
    paymentStatus: 'pending' | 'processed' | 'paid';
    paymentDate?: Date;
    paymentMethod?: 'bank-transfer' | 'cheque' | 'cash';
    transactionId?: string;
    remarks?: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Salary slip interface for PDF generation
 */
export interface ISalarySlip {
    employeeId: string;
    employeeName: string;
    department: string;
    designation: string;
    month: string;
    year: number;
    components: ISalaryComponents;
    deductions: IDeductions;
    grossSalary: string;
    netSalary: string;
    attendanceDetails: IAttendanceDetails;
    paymentStatus: string;
    paymentDate?: string;
    generatedOn: string;
}

/**
 * Salary document type with methods
 */
export interface ISalaryDocument extends Document, ISalary {
    getFormattedSalary(): { gross: string; net: string };
}

/**
 * Salary model static methods
 */
interface ISalaryModel extends Model<ISalaryDocument> {
    /**
     * Get yearly salary summary for a user
     */
    getYearlySalary(
        userId: Types.ObjectId | string,
        year: number
    ): Promise<{
        totalGross: number;
        totalNet: number;
        totalDeductions: number;
        monthlyBreakdown: ISalaryDocument[];
    }>;

    /**
     * Generate salary slip data for PDF
     */
    generateSalarySlip(salaryId: Types.ObjectId | string): Promise<ISalarySlip | null>;
}

// =====================================
// SCHEMA
// =====================================

/**
 * Salary components sub-schema
 */
const componentsSchema = new Schema<ISalaryComponents>(
    {
        basicSalary: {
            type: Number,
            required: [true, 'Basic salary is required'],
            min: [0, 'Salary cannot be negative'],
        },
        houseRentAllowance: {
            type: Number,
            default: 0,
            min: 0,
        },
        medicalAllowance: {
            type: Number,
            default: 0,
            min: 0,
        },
        transportAllowance: {
            type: Number,
            default: 0,
            min: 0,
        },
        otherAllowances: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    { _id: false }
);

/**
 * Deductions sub-schema
 */
const deductionsSchema = new Schema<IDeductions>(
    {
        providentFund: {
            type: Number,
            default: 0,
            min: 0,
        },
        professionalTax: {
            type: Number,
            default: 0,
            min: 0,
        },
        incomeTax: {
            type: Number,
            default: 0,
            min: 0,
        },
        otherDeductions: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    { _id: false }
);

/**
 * Attendance details sub-schema
 */
const attendanceDetailsSchema = new Schema<IAttendanceDetails>(
    {
        totalWorkingDays: {
            type: Number,
            default: 0,
            min: 0,
        },
        presentDays: {
            type: Number,
            default: 0,
            min: 0,
        },
        absentDays: {
            type: Number,
            default: 0,
            min: 0,
        },
        paidLeaveDays: {
            type: Number,
            default: 0,
            min: 0,
        },
        unpaidLeaveDays: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    { _id: false }
);

/**
 * Main Salary schema
 */
const salarySchema = new Schema<ISalaryDocument, ISalaryModel>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
            index: true,
        },
        month: {
            type: Number,
            required: [true, 'Month is required'],
            min: [1, 'Month must be between 1 and 12'],
            max: [12, 'Month must be between 1 and 12'],
        },
        year: {
            type: Number,
            required: [true, 'Year is required'],
            min: [2000, 'Invalid year'],
            max: [2100, 'Invalid year'],
        },
        components: {
            type: componentsSchema,
            required: true,
        },
        deductions: {
            type: deductionsSchema,
            default: () => ({}),
        },
        grossSalary: {
            type: Number,
            default: 0,
            min: 0,
        },
        netSalary: {
            type: Number,
            default: 0,
            min: 0,
        },
        attendanceDetails: {
            type: attendanceDetailsSchema,
            default: () => ({}),
        },
        paymentStatus: {
            type: String,
            enum: {
                values: ['pending', 'processed', 'paid'],
                message: 'Invalid payment status',
            },
            default: 'pending',
            index: true,
        },
        paymentDate: {
            type: Date,
            default: null,
        },
        paymentMethod: {
            type: String,
            enum: {
                values: ['bank-transfer', 'cheque', 'cash'],
                message: 'Invalid payment method',
            },
            default: null,
        },
        transactionId: {
            type: String,
            trim: true,
            default: '',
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

// Unique constraint - one salary record per user per month
salarySchema.index({ userId: 1, month: 1, year: 1 }, { unique: true });
salarySchema.index({ year: 1, month: 1 });

// =====================================
// PRE-SAVE HOOKS
// =====================================

/**
 * Auto-calculate gross and net salary before saving
 */
salarySchema.pre('save', function () {
    // Calculate gross salary (sum of all components)
    this.grossSalary =
        this.components.basicSalary +
        this.components.houseRentAllowance +
        this.components.medicalAllowance +
        this.components.transportAllowance +
        this.components.otherAllowances;

    // Calculate total deductions
    const totalDeductions =
        this.deductions.providentFund +
        this.deductions.professionalTax +
        this.deductions.incomeTax +
        this.deductions.otherDeductions;

    // Calculate net salary
    this.netSalary = this.grossSalary - totalDeductions;

    // Ensure net salary is not negative
    if (this.netSalary < 0) {
        this.netSalary = 0;
    }
});

// =====================================
// INSTANCE METHODS
// =====================================

/**
 * Get formatted salary values
 */
salarySchema.methods.getFormattedSalary = function (): {
    gross: string;
    net: string;
} {
    const formatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    });

    return {
        gross: formatter.format(this.grossSalary),
        net: formatter.format(this.netSalary),
    };
};

// =====================================
// STATIC METHODS
// =====================================

/**
 * Get yearly salary summary
 */
salarySchema.statics.getYearlySalary = async function (
    userId: Types.ObjectId | string,
    year: number
): Promise<{
    totalGross: number;
    totalNet: number;
    totalDeductions: number;
    monthlyBreakdown: ISalaryDocument[];
}> {
    const salaries = await this.find({
        userId: new Types.ObjectId(userId.toString()),
        year,
    }).sort({ month: 1 });

    const totals = salaries.reduce(
        (acc, salary) => {
            acc.totalGross += salary.grossSalary;
            acc.totalNet += salary.netSalary;
            acc.totalDeductions +=
                salary.deductions.providentFund +
                salary.deductions.professionalTax +
                salary.deductions.incomeTax +
                salary.deductions.otherDeductions;
            return acc;
        },
        { totalGross: 0, totalNet: 0, totalDeductions: 0 }
    );

    return {
        ...totals,
        monthlyBreakdown: salaries,
    };
};

/**
 * Generate salary slip data for PDF
 */
salarySchema.statics.generateSalarySlip = async function (
    salaryId: Types.ObjectId | string
): Promise<ISalarySlip | null> {
    const salary = await this.findById(salaryId).populate(
        'userId',
        'employeeId personalDetails.firstName personalDetails.lastName jobDetails.department jobDetails.designation'
    );

    if (!salary) {
        return null;
    }

    const user = salary.userId as unknown as {
        employeeId: string;
        personalDetails: { firstName: string; lastName: string };
        jobDetails: { department: string; designation: string };
    };

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
    ];

    const formatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    });

    return {
        employeeId: user.employeeId,
        employeeName: `${user.personalDetails.firstName} ${user.personalDetails.lastName}`,
        department: user.jobDetails.department,
        designation: user.jobDetails.designation,
        month: monthNames[salary.month - 1],
        year: salary.year,
        components: salary.components,
        deductions: salary.deductions,
        grossSalary: formatter.format(salary.grossSalary),
        netSalary: formatter.format(salary.netSalary),
        attendanceDetails: salary.attendanceDetails,
        paymentStatus: salary.paymentStatus,
        paymentDate: salary.paymentDate?.toLocaleDateString('en-IN'),
        generatedOn: new Date().toLocaleDateString('en-IN'),
    };
};

// =====================================
// EXPORT
// =====================================

const Salary = mongoose.model<ISalaryDocument, ISalaryModel>('Salary', salarySchema);

export default Salary;
