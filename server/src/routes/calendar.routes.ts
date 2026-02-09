
import express from 'express';
import {
    getHolidays,
    createHoliday,
    deleteHoliday,
    getEvents,
    createEvent,
    deleteEvent,
    getCalendarData
} from '../controllers/calendar.controller';
import { isAuthenticated, authorizeRoles } from '../middlewares/auth.middleware';

const router = express.Router();

router.use(isAuthenticated);

// Aggregated Data
router.get('/all', getCalendarData);

// Holidays
router.get('/holidays', getHolidays);
router.post('/holidays', authorizeRoles('admin', 'hr'), createHoliday);
router.delete('/holidays/:id', authorizeRoles('admin', 'hr'), deleteHoliday);

// Events
router.get('/events', getEvents);
router.post('/events', authorizeRoles('admin', 'hr'), createEvent);
router.delete('/events/:id', authorizeRoles('admin', 'hr'), deleteEvent);

export default router;
