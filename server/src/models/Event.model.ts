import mongoose, { Schema, Document } from 'mongoose';

export interface IEvent extends Document {
    title: string;
    description: string;
    startDate: Date;
    endDate: Date;
    type: 'meeting' | 'workshop' | 'celebration' | 'other';
    organizer: mongoose.Types.ObjectId;
    attendees: mongoose.Types.ObjectId[];
    location?: string;
    createdAt: Date;
    updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            trim: true,
        },
        startDate: {
            type: Date,
            required: true,
        },
        endDate: {
            type: Date,
            required: true,
        },
        type: {
            type: String,
            enum: ['meeting', 'workshop', 'celebration', 'other'],
            default: 'other',
        },
        organizer: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        attendees: [{
            type: Schema.Types.ObjectId,
            ref: 'User',
        }],
        location: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

// Index for efficient date range queries
eventSchema.index({ startDate: 1, endDate: 1 });

export const Event = mongoose.model<IEvent>('Event', eventSchema);
