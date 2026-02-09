
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    format,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isSameMonth,
    isSameDay,
    addMonths,
    subMonths,
    isToday
} from 'date-fns';
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Plus
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import calendarService from '../../services/calendarService';
import type { CalendarData } from '../../services/calendarService';
import { cn } from '../../utils/cn';

type ModalType = 'holiday' | 'event' | null;

const CalendarManagement: React.FC = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [modalType, setModalType] = useState<ModalType>(null);
    const queryClient = useQueryClient();

    // Fetch Calendar Data
    const { data } = useQuery({
        queryKey: ['calendar', format(currentDate, 'MM-yyyy')],
        queryFn: () => calendarService.getCalendarData(
            currentDate.getMonth() + 1,
            currentDate.getFullYear()
        ),
    });

    const calendarData: CalendarData = (data as any)?.data || { holidays: [], events: [], myLeaves: [] };

    // Mutations
    const holidayMutation = useMutation({
        mutationFn: calendarService.createHoliday,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['calendar'] });
            toast.success('Holiday added successfully');
            setModalType(null);
        },
        onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to add holiday')
    });

    const eventMutation = useMutation({
        mutationFn: calendarService.createEvent,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['calendar'] });
            toast.success('Event scheduled successfully');
            setModalType(null);
        },
        onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to schedule event')
    });

    // Calendar Logic
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
    const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

    // Get items for a specific date
    const getItemsForDate = (date: Date) => {
        const holidays = calendarData.holidays.filter(h => isSameDay(new Date(h.date), date));
        const events = calendarData.events.filter(e =>
            isSameDay(new Date(e.startDate), date) ||
            (new Date(e.startDate) <= date && new Date(e.endDate) >= date)
        );
        const leaves = calendarData.myLeaves.filter(l =>
            isSameDay(new Date(l.startDate), date) ||
            (new Date(l.startDate) <= date && new Date(l.endDate) >= date)
        );
        return { holidays, events, leaves };
    };

    return (
        <div className="h-[calc(100vh-6rem)] flex flex-col space-y-4">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <CalendarIcon className="w-8 h-8 text-indigo-600" />
                        Company Calendar
                    </h1>
                    <div className="flex items-center bg-white rounded-lg border border-gray-200 p-1">
                        <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-md">
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <span className="px-4 font-semibold text-lg w-40 text-center">
                            {format(currentDate, 'MMMM yyyy')}
                        </span>
                        <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-md">
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={() => setModalType('holiday')}
                        className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Add Holiday
                    </button>
                    <button
                        onClick={() => setModalType('event')}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Schedule Event
                    </button>
                </div>
            </div>

            {/* Calendar Grid */}
            <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
                {/* Weekday Headers */}
                <div className="grid grid-cols-7 border-b border-gray-200">
                    {weekDays.map(day => (
                        <div key={day} className="py-3 text-center text-sm font-semibold text-gray-500 bg-gray-50 border-r last:border-r-0 border-gray-100">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Days */}
                <div className="grid grid-cols-7 flex-1 auto-rows-fr">
                    {calendarDays.map((day) => {
                        const { holidays, events, leaves } = getItemsForDate(day);
                        const isCurrentMonth = isSameMonth(day, monthStart);

                        return (
                            <div
                                key={day.toISOString()}
                                className={cn(
                                    "min-h-[120px] p-2 border-b border-r last:border-r-0 border-gray-100 relative group transition-colors hover:bg-gray-50",
                                    !isCurrentMonth && "bg-gray-50/50 text-gray-400"
                                )}
                            >
                                <span className={cn(
                                    "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full mb-1",
                                    isToday(day) ? "bg-indigo-600 text-white" : "text-gray-700"
                                )}>
                                    {format(day, 'd')}
                                </span>

                                <div className="space-y-1">
                                    {holidays.map(h => (
                                        <div key={h._id} className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-md font-medium truncate border border-red-200">
                                            🎉 {h.name}
                                        </div>
                                    ))}
                                    {events.map(e => (
                                        <div key={e._id} className="text-xs px-2 py-1 bg-indigo-100 text-indigo-700 rounded-md font-medium truncate border border-indigo-200">
                                            📅 {e.title}
                                        </div>
                                    ))}
                                    {leaves.map((l: any) => (
                                        <div key={l._id} className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded-md font-medium truncate border border-yellow-200">
                                            🌴 Leave ({l.leaveType})
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {modalType === 'holiday' && (
                <AddHolidayModal
                    isOpen={true}
                    onClose={() => setModalType(null)}
                    onSubmit={holidayMutation.mutate}
                />
            )}

            {modalType === 'event' && (
                <AddEventModal
                    isOpen={true}
                    onClose={() => setModalType(null)}
                    onSubmit={eventMutation.mutate}
                />
            )}
        </div>
    );
};

// Sub-components for Modals
const AddHolidayModal = ({ isOpen, onClose, onSubmit }: any) => {
    const { register, handleSubmit } = useForm();
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                <h3 className="text-lg font-bold mb-4">Add Holiday</h3>
                <form onSubmit={handleSubmit((data) => onSubmit(data))} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Name</label>
                        <input {...register('name', { required: true })} className="input-field w-full" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Date</label>
                        <input type="date" {...register('date', { required: true })} className="input-field w-full" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Type</label>
                        <select {...register('type')} className="input-field w-full">
                            <option value="public">Public</option>
                            <option value="company">Company</option>
                            <option value="optional">Optional</option>
                        </select>
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
                        <button type="submit" className="btn-primary">Add Holiday</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const AddEventModal = ({ isOpen, onClose, onSubmit }: any) => {
    const { register, handleSubmit } = useForm();
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                <h3 className="text-lg font-bold mb-4">Schedule Event</h3>
                <form onSubmit={handleSubmit((data) => onSubmit(data))} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Title</label>
                        <input {...register('title', { required: true })} className="input-field w-full" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Start Date</label>
                            <input type="datetime-local" {...register('startDate', { required: true })} className="input-field w-full" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">End Date</label>
                            <input type="datetime-local" {...register('endDate', { required: true })} className="input-field w-full" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Type</label>
                        <select {...register('type')} className="input-field w-full">
                            <option value="meeting">Meeting</option>
                            <option value="workshop">Workshop</option>
                            <option value="celebration">Celebration</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Details</label>
                        <textarea {...register('description')} className="input-field w-full" rows={3} />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
                        <button type="submit" className="btn-primary">Schedule Event</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CalendarManagement;
