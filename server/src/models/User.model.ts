/**
 * User Model
 * 
 * Comprehensive user schema for Dayflow HRMS with:
 * - Authentication fields (email, password, tokens)
 * - Personal details (name, address, emergency contact)
 * - Job details (department, designation, employment type)
 * - Leave balance tracking
 * - User preferences
 * 
 * Features:
 * - Password hashing with bcrypt
 * - Auto-generated employee IDs
 * - Virtual fields (fullName)
 * - Instance methods (password comparison, token generation)
 * - Static methods (find by email/employeeId)
 * - Comprehensive indexes for query optimization
 */

import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// =====================================
// INTERFACES
// =====================================

/**
 * Address sub-document interface
 */
interface IAddress {
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
}

/**
 * Emergency contact sub-document interface
 */
interface IEmergencyContact {
    name: string;
    relationship: string;
    phone: string;
}

/**
 * Personal details sub-document interface
 */
interface IPersonalDetails {
    firstName: string;
    lastName: string;
    phone: string;
    dateOfBirth: Date;
    gender: 'male' | 'female' | 'other';
    address: IAddress;
    emergencyContact: IEmergencyContact;
}

/**
 * Job details sub-document interface
 */
interface IJobDetails {
    department: string;
    designation: string;
    joiningDate: Date;
    employmentType: 'full-time' | 'part-time' | 'contract' | 'intern';
    workLocation: string;
    reportingManager?: Types.ObjectId;
    shift: 'morning' | 'evening' | 'night' | 'flexible';
}

/**
 * Leave balance sub-document interface
 */
interface ILeaveBalance {
    paid: number;
    sick: number;
    casual: number;
    unpaid: number;
}

/**
 * User preferences sub-document interface
 */
interface IPreferences {
    theme: 'light' | 'dark';
    notifications: boolean;
    language: string;
}

/**
 * Documents sub-document interface
 */
interface IDocuments {
    idProof?: string;
    certificates: string[];
    payslips: string[];
}

/**
 * Main User interface (document properties)
 */
export interface IUser {
    // Authentication
    employeeId: string;
    email: string;
    password: string;
    role: 'employee' | 'hr' | 'admin' | 'manager';
    isVerified: boolean;
    verificationToken?: string;
    resetPasswordToken?: string;
    resetPasswordExpire?: Date;

    // Personal Details
    personalDetails: IPersonalDetails;

    // Job Details
    jobDetails: IJobDetails;

    // Profile
    profilePicture?: string;

    // Leave Balance
    leaveBalance: ILeaveBalance;

    // Documents
    documents: IDocuments;

    // Settings
    preferences: IPreferences;

    // Timestamps
    lastLogin?: Date;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * User instance methods interface
 */
interface IUserMethods {
    /**
     * Compare entered password with hashed password in database
     * @param candidatePassword - Plain text password to compare
     * @returns Promise resolving to true if passwords match
     */
    comparePassword(candidatePassword: string): Promise<boolean>;

    /**
     * Generate email verification token
     * Sets verificationToken field and returns the unhashed token
     * @returns Unhashed verification token to send via email
     */
    generateVerificationToken(): string;

    /**
     * Generate password reset token
     * Sets resetPasswordToken and resetPasswordExpire fields
     * @returns Unhashed reset token to send via email
     */
    generatePasswordResetToken(): string;
}

/**
 * User document type (combines Document, IUser, and methods)
 */
export interface IUserDocument extends Document, IUser, IUserMethods {
    // Virtual fields
    fullName: string;
}

/**
 * User model static methods interface
 */
interface IUserModel extends Model<IUserDocument, object, IUserMethods> {
    /**
     * Find user by email address
     * @param email - Email to search for
     * @returns Promise resolving to user document or null
     */
    findByEmail(email: string): Promise<IUserDocument | null>;

    /**
     * Find user by employee ID
     * @param employeeId - Employee ID to search for
     * @returns Promise resolving to user document or null
     */
    findByEmployeeId(employeeId: string): Promise<IUserDocument | null>;
}

// =====================================
// SUB-SCHEMAS
// =====================================

/**
 * Address sub-schema
 */
const addressSchema = new Schema<IAddress>(
    {
        street: {
            type: String,
            trim: true,
            default: '',
        },
        city: {
            type: String,
            trim: true,
            default: '',
        },
        state: {
            type: String,
            trim: true,
            default: '',
        },
        pincode: {
            type: String,
            trim: true,
            validate: {
                validator: function (v: string) {
                    // Allow empty or valid 6-digit pincode
                    return !v || /^\d{6}$/.test(v);
                },
                message: 'Pincode must be 6 digits',
            },
            default: '',
        },
        country: {
            type: String,
            trim: true,
            default: 'India',
        },
    },
    { _id: false }
);

/**
 * Emergency contact sub-schema
 */
const emergencyContactSchema = new Schema<IEmergencyContact>(
    {
        name: {
            type: String,
            trim: true,
            default: '',
        },
        relationship: {
            type: String,
            trim: true,
            default: '',
        },
        phone: {
            type: String,
            trim: true,
            validate: {
                validator: function (v: string) {
                    // Allow empty or valid 10-digit phone
                    return !v || /^\d{10}$/.test(v);
                },
                message: 'Phone number must be 10 digits',
            },
            default: '',
        },
    },
    { _id: false }
);

/**
 * Personal details sub-schema
 */
const personalDetailsSchema = new Schema<IPersonalDetails>(
    {
        firstName: {
            type: String,
            required: [true, 'First name is required'],
            trim: true,
            maxlength: [50, 'First name cannot exceed 50 characters'],
        },
        lastName: {
            type: String,
            required: [true, 'Last name is required'],
            trim: true,
            maxlength: [50, 'Last name cannot exceed 50 characters'],
        },
        phone: {
            type: String,
            trim: true,
            validate: {
                validator: function (v: string) {
                    return !v || /^\d{10}$/.test(v);
                },
                message: 'Phone number must be 10 digits',
            },
            default: '',
        },
        dateOfBirth: {
            type: Date,
            default: null,
        },
        gender: {
            type: String,
            enum: {
                values: ['male', 'female', 'other'],
                message: 'Gender must be male, female, or other',
            },
            default: 'other',
        },
        address: {
            type: addressSchema,
            default: () => ({}),
        },
        emergencyContact: {
            type: emergencyContactSchema,
            default: () => ({}),
        },
    },
    { _id: false }
);

/**
 * Job details sub-schema
 */
const jobDetailsSchema = new Schema<IJobDetails>(
    {
        department: {
            type: String,
            required: [true, 'Department is required'],
            trim: true,
            enum: {
                values: [
                    'Engineering',
                    'HR',
                    'Sales',
                    'Marketing',
                    'Finance',
                    'Operations',
                    'Design',
                    'Product',
                    'Support',
                    'Legal',
                    'Admin',
                    'Other',
                ],
                message: 'Invalid department',
            },
        },
        designation: {
            type: String,
            required: [true, 'Designation is required'],
            trim: true,
            maxlength: [100, 'Designation cannot exceed 100 characters'],
        },
        joiningDate: {
            type: Date,
            required: [true, 'Joining date is required'],
            default: Date.now,
        },
        employmentType: {
            type: String,
            enum: {
                values: ['full-time', 'part-time', 'contract', 'intern'],
                message: 'Invalid employment type',
            },
            default: 'full-time',
        },
        workLocation: {
            type: String,
            trim: true,
            default: 'Office',
        },
        reportingManager: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            default: null,
        },
        shift: {
            type: String,
            enum: {
                values: ['morning', 'evening', 'night', 'flexible'],
                message: 'Invalid shift type',
            },
            default: 'morning',
        },
    },
    { _id: false }
);

/**
 * Leave balance sub-schema
 */
const leaveBalanceSchema = new Schema<ILeaveBalance>(
    {
        paid: {
            type: Number,
            default: 20,
            min: [0, 'Leave balance cannot be negative'],
        },
        sick: {
            type: Number,
            default: 10,
            min: [0, 'Leave balance cannot be negative'],
        },
        casual: {
            type: Number,
            default: 12,
            min: [0, 'Leave balance cannot be negative'],
        },
        unpaid: {
            type: Number,
            default: 0,
            min: [0, 'Leave balance cannot be negative'],
        },
    },
    { _id: false }
);

/**
 * Preferences sub-schema
 */
const preferencesSchema = new Schema<IPreferences>(
    {
        theme: {
            type: String,
            enum: ['light', 'dark'],
            default: 'light',
        },
        notifications: {
            type: Boolean,
            default: true,
        },
        language: {
            type: String,
            default: 'en',
        },
    },
    { _id: false }
);

/**
 * Documents sub-schema
 */
const documentsSchema = new Schema<IDocuments>(
    {
        idProof: {
            type: String,
            default: '',
        },
        certificates: [
            {
                type: String,
            },
        ],
        payslips: [
            {
                type: String,
            },
        ],
    },
    { _id: false }
);

// =====================================
// MAIN USER SCHEMA
// =====================================

const userSchema = new Schema<IUserDocument, IUserModel, IUserMethods>(
    {
        // Authentication
        employeeId: {
            type: String,
            unique: true,
            uppercase: true,
            trim: true,
            // Will be auto-generated if not provided (in pre-save hook)
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            validate: {
                validator: function (v: string) {
                    return /^[\w-]+(\.[\w-]+)*@([\w-]+\.)+[a-zA-Z]{2,7}$/.test(v);
                },
                message: 'Please provide a valid email address',
            },
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [8, 'Password must be at least 8 characters'],
            select: false, // Don't include password in queries by default
        },
        role: {
            type: String,
            enum: {
                values: ['employee', 'hr', 'admin', 'manager'],
                message: 'Role must be employee, hr, admin, or manager',
            },
            default: 'employee',
        },
        isVerified: {
            type: Boolean,
            default: false,
        },
        verificationToken: {
            type: String,
            select: false,
        },
        resetPasswordToken: {
            type: String,
            select: false,
        },
        resetPasswordExpire: {
            type: Date,
            select: false,
        },

        // Sub-documents
        personalDetails: {
            type: personalDetailsSchema,
            required: true,
        },
        jobDetails: {
            type: jobDetailsSchema,
            required: true,
        },
        profilePicture: {
            type: String,
            default: '',
        },
        documents: {
            type: documentsSchema,
            default: () => ({ idProof: '', certificates: [] }),
        },
        leaveBalance: {
            type: leaveBalanceSchema,
            default: () => ({}),
        },
        preferences: {
            type: preferencesSchema,
            default: () => ({}),
        },

        // Timestamps
        lastLogin: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true, // Adds createdAt and updatedAt automatically
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// =====================================
// VIRTUAL FIELDS
// =====================================

/**
 * Virtual field: fullName
 * Returns the full name of the user (firstName + lastName)
 */
userSchema.virtual('fullName').get(function (this: IUserDocument) {
    return `${this.personalDetails.firstName} ${this.personalDetails.lastName}`;
});

// =====================================
// INDEXES
// =====================================

// Unique indexes are already created by unique: true in schema
// Additional indexes for query optimization
userSchema.index({ role: 1 });
userSchema.index({ 'jobDetails.department': 1 });
userSchema.index({ 'jobDetails.joiningDate': 1 });
userSchema.index({ isVerified: 1 });
userSchema.index({ createdAt: -1 });

// =====================================
// PRE-SAVE HOOKS
// =====================================

/**
 * Pre-save hook for password hashing and employeeId generation
 */
userSchema.pre('save', async function () {
    // Auto-generate employeeId if not provided
    if (!this.employeeId) {
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000)
            .toString()
            .padStart(3, '0');
        this.employeeId = `EMP${timestamp}${random}`;
    }

    // Only hash password if it's modified (or new)
    if (!this.isModified('password')) {
        return;
    }

    // Generate salt with 12 rounds
    const salt = await bcrypt.genSalt(12);
    // Hash the password
    this.password = await bcrypt.hash(this.password, salt);
});

// =====================================
// INSTANCE METHODS
// =====================================

/**
 * Compare entered password with hashed password
 * @param candidatePassword - Plain text password to compare
 * @returns Promise resolving to true if passwords match
 */
userSchema.methods.comparePassword = async function (
    candidatePassword: string
): Promise<boolean> {
    // Password field is select: false, so we need to have it explicitly
    return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Generate email verification token
 * Creates a random token, hashes it, and stores the hash in the database
 * @returns The unhashed token to be sent via email
 */
userSchema.methods.generateVerificationToken = function (): string {
    // Generate random token
    const token = crypto.randomBytes(32).toString('hex');

    // Hash token and store in database
    this.verificationToken = crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');

    return token;
};

/**
 * Generate password reset token
 * Creates a random token with expiration (10 minutes)
 * @returns The unhashed token to be sent via email
 */
userSchema.methods.generatePasswordResetToken = function (): string {
    // Generate random token
    const token = crypto.randomBytes(32).toString('hex');

    // Hash token and store in database
    this.resetPasswordToken = crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');

    // Set expiration (10 minutes from now)
    this.resetPasswordExpire = new Date(Date.now() + 10 * 60 * 1000);

    return token;
};

// =====================================
// STATIC METHODS
// =====================================

/**
 * Find user by email address
 * @param email - Email address to search for
 * @returns Promise resolving to user document or null
 */
userSchema.statics.findByEmail = async function (
    email: string
): Promise<IUserDocument | null> {
    return this.findOne({ email: email.toLowerCase() });
};

/**
 * Find user by employee ID
 * @param employeeId - Employee ID to search for
 * @returns Promise resolving to user document or null
 */
userSchema.statics.findByEmployeeId = async function (
    employeeId: string
): Promise<IUserDocument | null> {
    return this.findOne({ employeeId: employeeId.toUpperCase() });
};

// =====================================
// MODEL EXPORT
// =====================================

const User = mongoose.model<IUserDocument, IUserModel>('User', userSchema);

export default User;
