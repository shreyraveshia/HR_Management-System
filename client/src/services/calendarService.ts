
import api from './api';

export interface Holiday {
    _id: string;
    date: string;
    name: string;
    type: 'public' | 'company' | 'optional';
    description?: string;
}

export interface CalendarEvent {
    _id: string;
    title: string;
    description?: string;
    startDate: string;
    endDate: string;
    type: 'meeting' | 'workshop' | 'celebration' | 'other';
    organizer: {
        _id: string;
        personalDetails: {
            firstName: string;
            lastName: string;
        };
    };
    location?: string;
}

export interface CalendarData {
    holidays: Holiday[];
    events: CalendarEvent[];
    myLeaves: any[]; // Using any for leave type reuse to avoid circular deps or duplication
}

const calendarService = {
    getCalendarData: async (month: number, year: number) => {
        return api.get('/calendar/all', { params: { month, year } });
    },

    getHolidays: async (year?: number) => {
        return api.get('/calendar/holidays', { params: { year } });
    },

    createHoliday: async (data: any) => {
        return api.post('/calendar/holidays', data);
    },

    deleteHoliday: async (id: string) => {
        return api.delete(`/calendar/holidays/${id}`);
    },

    createEvent: async (data: any) => {
        return api.post('/calendar/events', data);
    },

    deleteEvent: async (id: string) => {
        return api.delete(`/calendar/events/${id}`);
    }
};

export default calendarService;
