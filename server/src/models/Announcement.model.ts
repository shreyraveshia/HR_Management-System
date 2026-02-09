
import mongoose, { Document, Model, Schema, Types } from 'mongoose';

// =====================================
// INTERFACES
// =====================================

export interface IAnnouncement {
    title: string;
    content: string;
    priority: 'low' | 'medium' | 'high';
    targetDepartment?: string;
    author: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

export interface IAnnouncementDocument extends Document, IAnnouncement { }

export interface IAnnouncementModel extends Model<IAnnouncementDocument> { }

// =====================================
// SCHEMA
// =====================================

const announcementSchema = new Schema<IAnnouncementDocument, IAnnouncementModel>(
    {
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            maxlength: [100, 'Title cannot exceed 100 characters'],
        },
        content: {
            type: String,
            required: [true, 'Content is required'],
            trim: true,
        },
        priority: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'medium',
        },
        targetDepartment: {
            type: String,
            trim: true,
            default: null, // null means all departments
        },
        author: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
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

announcementSchema.index({ createdAt: -1 }); // For sorting by newest
announcementSchema.index({ targetDepartment: 1 });

// =====================================
// EXPORT
// =====================================

const Announcement = mongoose.model<IAnnouncementDocument, IAnnouncementModel>(
    'Announcement',
    announcementSchema
);

export default Announcement;
