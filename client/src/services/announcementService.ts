
import api from './api';

export interface Announcement {
    id: string;
    title: string;
    content: string;
    priority: 'low' | 'medium' | 'high';
    targetDepartment?: string;
    author: {
        _id: string;
        personalDetails: {
            firstName: string;
            lastName: string;
        };
    };
    createdAt: string;
}

export interface CreateAnnouncementData {
    title: string;
    content: string;
    priority: 'low' | 'medium' | 'high';
    targetDepartment?: string;
}

const announcementService = {
    getAllAnnouncements: async (params?: { limit?: number; page?: number }) => {
        return api.get('/announcements', { params });
    },
    createAnnouncement: async (data: CreateAnnouncementData) => {
        return api.post('/announcements', data);
    },
    deleteAnnouncement: async (id: string) => {
        return api.delete(`/announcements/${id}`);
    }
};

export default announcementService;
