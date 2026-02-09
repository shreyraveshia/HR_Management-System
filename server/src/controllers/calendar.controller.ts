
import { Request, Response } from 'express';
import { Holiday } from '../models/Holiday.model';
import { Event } from '../models/Event.model';
import Leave from '../models/Leave.model';
import { AppError } from '../middlewares/errorMiddleware';
import dayjs from 'dayjs';

// ==========================================
// HOLIDAY CONTROLLERS
// ==========================================

export const getHolidays = async (req: Request, res: Response) => {
    const { year } = req.query;
    const query = year ? {
        date: {
            $gte: new Date(`${year}-01-01`),
            $lte: new Date(`${year}-12-31`)
        }
    } : {};

    const holidays = await Holiday.find(query).sort({ date: 1 });

    res.status(200).json({
        success: true,
        count: holidays.length,
        holidays
    });
};

export const createHoliday = async (req: Request, res: Response) => {
    const { date, name, type, description, isRecurring } = req.body;

    const existingHoliday = await Holiday.findOne({ date });
    if (existingHoliday) {
        throw new AppError('Holiday already exists on this date', 400);
    }

    const holiday = await Holiday.create({
        date,
        name,
        type,
        description,
        isRecurring
    });

    res.status(201).json({
        success: true,
        holiday
    });
};

export const deleteHoliday = async (req: Request, res: Response) => {
    const holiday = await Holiday.findByIdAndDelete(req.params.id);

    if (!holiday) {
        throw new AppError('Holiday not found', 404);
    }

    res.status(200).json({
        success: true,
        message: 'Holiday deleted successfully'
    });
};

// ==========================================
// EVENT CONTROLLERS
// ==========================================

export const getEvents = async (req: Request, res: Response) => {
    const { month, year } = req.query;
    let query = {};

    if (month && year) {
        const startDate = dayjs(`${year}-${month}-01`).startOf('month').toDate();
        const endDate = dayjs(`${year}-${month}-01`).endOf('month').toDate();

        query = {
            startDate: { $gte: startDate },
            endDate: { $lte: endDate }
        };
    }

    const events = await Event.find(query)
        .populate('organizer', 'personalDetails.firstName personalDetails.lastName')
        .sort({ startDate: 1 });

    res.status(200).json({
        success: true,
        count: events.length,
        events
    });
};

export const createEvent = async (req: Request, res: Response) => {
    // @ts-ignore
    const userId = req.user._id;

    const event = await Event.create({
        ...req.body,
        organizer: userId
    });

    res.status(201).json({
        success: true,
        event
    });
};

export const deleteEvent = async (req: Request, res: Response) => {
    const event = await Event.findByIdAndDelete(req.params.id);

    if (!event) {
        throw new AppError('Event not found', 404);
    }

    res.status(200).json({
        success: true,
        message: 'Event deleted successfully'
    });
};

// ==========================================
// AGGREGATED CALENDAR DATA
// ==========================================

export const getCalendarData = async (req: Request, res: Response) => {
    const { month, year } = req.query;

    if (!month || !year) {
        throw new AppError('Month and Year are required', 400);
    }

    const startDate = dayjs(`${year}-${month}-01`).startOf('month').toDate();
    const endDate = dayjs(`${year}-${month}-01`).endOf('month').toDate();

    // 1. Fetch Holidays
    const holidays = await Holiday.find({
        date: { $gte: startDate, $lte: endDate }
    });

    // 2. Fetch Events
    const events = await Event.find({
        $or: [
            { startDate: { $gte: startDate, $lte: endDate } },
            { endDate: { $gte: startDate, $lte: endDate } }
        ]
    }).populate('organizer', 'personalDetails.firstName personalDetails.lastName');

    // 3. Fetch User's Leaves (Approved only)
    // @ts-ignore
    const userId = req.user._id;
    const leaves = await Leave.find({
        employee: userId,
        status: 'approved',
        $or: [
            { startDate: { $gte: startDate, $lte: endDate } },
            { endDate: { $gte: startDate, $lte: endDate } }
        ]
    });

    // 4. Fetch User's Birthdays (Optional - skip for now or implement later)

    res.status(200).json({
        success: true,
        data: {
            holidays,
            events,
            myLeaves: leaves
        }
    });
};
