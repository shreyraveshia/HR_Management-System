import mongoose, { Schema, Document } from 'mongoose';

export interface IHoliday extends Document {
    date: Date;
    name: string;
    type: 'public' | 'company' | 'optional';
    description?: string;
    isRecurring: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const holidaySchema = new Schema<IHoliday>(
    {
        date: {
            type: Date,
            required: true,
            unique: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        type: {
            type: String,
            enum: ['public', 'company', 'optional'],
            default: 'public',
        },
        description: {
            type: String,
            trim: true,
        },
        isRecurring: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

// Prevent duplicate holidays on the same date
holidaySchema.index({ date: 1 }, { unique: true });

export const Holiday = mongoose.model<IHoliday>('Holiday', holidaySchema);
