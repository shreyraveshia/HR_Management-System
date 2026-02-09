/**
 * Employee Profile Page
 * 
 * Comprehensive profile page with tabs for personal details, job info, documents, and settings
 */

import { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    User,
    Mail,
    Phone,
    Calendar,
    MapPin,
    Briefcase,
    Building2,
    Copy,
    Check,
    Camera,
    Edit3,
    Save,
    FileText,
    Upload,
    Download,
    Eye,
    EyeOff,
    Sun,
    Moon,
    Monitor,
    Bell,
    Lock,
    Award,
    BadgeCheck,
    Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { userService } from '@/services/userService';
import { authService } from '@/services/authService';
import { cn } from '@/utils/cn';

// =====================================
// TYPES & SCHEMAS
// =====================================

const personalDetailsSchema = z.object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    phone: z.string().optional(),
    dateOfBirth: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    address: z.object({
        street: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        pincode: z.string().optional(),
        country: z.string().optional(),
    }).optional(),
    emergencyContact: z.object({
        name: z.string().optional(),
        relationship: z.string().optional(),
        phone: z.string().optional(),
    }).optional(),
});

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
});

type PersonalDetailsForm = z.infer<typeof personalDetailsSchema>;
type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

type TabId = 'personal' | 'job' | 'documents' | 'settings';

interface Tab {
    id: TabId;
    label: string;
    icon: React.ElementType;
}

interface Document {
    id: string;
    name: string;
    type: 'pdf' | 'image';
    url: string;
    uploadedAt: string;
    size: string;
}

// =====================================
// CONSTANTS
// =====================================

const tabs: Tab[] = [
    { id: 'personal', label: 'Personal Details', icon: User },
    { id: 'job', label: 'Job Information', icon: Briefcase },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Lock },
];


// =====================================
// HELPERS
// =====================================

function getPasswordStrength(password: string) {
    if (!password) return { score: 0, label: '', color: '' };
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    if (score <= 2) return { score: 1, label: 'Weak', color: 'bg-red-500' };
    if (score <= 3) return { score: 2, label: 'Medium', color: 'bg-yellow-500' };
    return { score: 3, label: 'Strong', color: 'bg-green-500' };
}

function calculateTenure(joiningDate: string): string {
    const start = new Date(joiningDate);
    const now = new Date();
    const years = now.getFullYear() - start.getFullYear();
    const months = now.getMonth() - start.getMonth();

    if (years === 0) {
        return `${months} months`;
    }
    return months > 0 ? `${years} years, ${months} months` : `${years} years`;
}

// =====================================
// SUB COMPONENTS
// =====================================

function InfoItem({
    icon: Icon,
    label,
    value,
    copyable = false
}: {
    icon: React.ElementType;
    label: string;
    value: string | undefined;
    copyable?: boolean;
}) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (value) {
            navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    return (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50">
            <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm text-neutral-500 dark:text-neutral-400">{label}</p>
                <p className="font-medium text-neutral-900 dark:text-white truncate">
                    {value || '-'}
                </p>
            </div>
            {copyable && value && (
                <button
                    onClick={handleCopy}
                    className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                >
                    {copied ? (
                        <Check className="w-4 h-4 text-green-500" />
                    ) : (
                        <Copy className="w-4 h-4 text-neutral-400" />
                    )}
                </button>
            )}
        </div>
    );
}

function Badge({
    children,
    variant = 'default'
}: {
    children: React.ReactNode;
    variant?: 'default' | 'success' | 'warning' | 'info';
}) {
    const variants = {
        default: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
        success: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
        warning: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',
        info: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',
    };

    return (
        <span className={cn('px-3 py-1 rounded-full text-sm font-medium', variants[variant])}>
            {children}
        </span>
    );
}

// =====================================
// TAB COMPONENTS
// =====================================

function PersonalDetailsTab() {
    const { user, updateUser } = useAuthStore();
    const [isEditing, setIsEditing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<PersonalDetailsForm>({
        resolver: zodResolver(personalDetailsSchema),
        defaultValues: {
            firstName: user?.personalDetails?.firstName || '',
            lastName: user?.personalDetails?.lastName || '',
            phone: user?.personalDetails?.phone || '',
            dateOfBirth: user?.personalDetails?.dateOfBirth?.toString().split('T')[0] || '',
            gender: user?.personalDetails?.gender,
            address: user?.personalDetails?.address || {},
            emergencyContact: {},
        },
    });

    const onSubmit = async (data: PersonalDetailsForm) => {
        setIsLoading(true);
        try {
            await authService.updateProfile({ personalDetails: data as any });
            updateUser({ personalDetails: data as any });
            toast.success('Profile updated successfully');
            setIsEditing(false);
        } catch (error) {
            toast.error('Failed to update profile');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancel = () => {
        reset();
        setIsEditing(false);
    };

    if (isEditing) {
        return (
            <motion.form
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-6"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            First Name *
                        </label>
                        <input
                            {...register('firstName')}
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                        {errors.firstName && (
                            <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Last Name *
                        </label>
                        <input
                            {...register('lastName')}
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                        {errors.lastName && (
                            <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Phone
                        </label>
                        <input
                            {...register('phone')}
                            type="tel"
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Date of Birth
                        </label>
                        <input
                            {...register('dateOfBirth')}
                            type="date"
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Gender
                        </label>
                        <select
                            {...register('gender')}
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        >
                            <option value="">Select gender</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                </div>

                {/* Address Section */}
                <div>
                    <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Address</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                Street
                            </label>
                            <input
                                {...register('address.street')}
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                City
                            </label>
                            <input
                                {...register('address.city')}
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                State
                            </label>
                            <input
                                {...register('address.state')}
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                Pincode
                            </label>
                            <input
                                {...register('address.pincode')}
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                Country
                            </label>
                            <input
                                {...register('address.country')}
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        disabled={isLoading}
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
                    >
                        {isLoading ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )}
                        Save Changes
                    </motion.button>
                    <button
                        type="button"
                        onClick={handleCancel}
                        className="px-6 py-2.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </motion.form>
        );
    }

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem icon={User} label="First Name" value={user?.personalDetails?.firstName} />
                <InfoItem icon={User} label="Last Name" value={user?.personalDetails?.lastName} />
                <InfoItem icon={Mail} label="Email" value={user?.email} copyable />
                <InfoItem icon={Phone} label="Phone" value={user?.personalDetails?.phone} />
                <InfoItem icon={Calendar} label="Date of Birth" value={user?.personalDetails?.dateOfBirth?.toString().split('T')[0]} />
                <InfoItem icon={User} label="Gender" value={user?.personalDetails?.gender} />
            </div>

            {/* Address */}
            <div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Address</h3>
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center flex-shrink-0">
                            <MapPin className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                            <p className="font-medium text-neutral-900 dark:text-white">
                                {user?.personalDetails?.address?.street || '-'}
                            </p>
                            <p className="text-neutral-500 dark:text-neutral-400">
                                {[
                                    user?.personalDetails?.address?.city,
                                    user?.personalDetails?.address?.state,
                                    user?.personalDetails?.address?.pincode,
                                ].filter(Boolean).join(', ') || 'Not provided'}
                            </p>
                            <p className="text-neutral-500 dark:text-neutral-400">
                                {user?.personalDetails?.address?.country || ''}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Button */}
            <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors"
            >
                <Edit3 className="w-4 h-4" />
                Edit Profile
            </motion.button>
        </motion.div>
    );
}

function JobInformationTab() {
    const { user } = useAuthStore();
    const joiningDate = user?.jobDetails?.joiningDate?.toString() || '2024-01-01';
    const tenure = useMemo(() => calculateTenure(joiningDate), [joiningDate]);

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem icon={BadgeCheck} label="Employee ID" value={user?.employeeId} copyable />
                <InfoItem icon={Building2} label="Department" value={user?.jobDetails?.department} />
                <InfoItem icon={Award} label="Designation" value={user?.jobDetails?.designation} />
                <InfoItem icon={Calendar} label="Joining Date" value={joiningDate.split('T')[0]} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 text-center">
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-2">Employment Type</p>
                    <Badge variant="info">{user?.jobDetails?.employmentType || 'Full-time'}</Badge>
                </div>
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 text-center">
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-2">Shift</p>
                    <Badge variant="warning">{user?.jobDetails?.shift || 'Morning'}</Badge>
                </div>
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 text-center">
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-2">Tenure</p>
                    <Badge variant="success">{tenure}</Badge>
                </div>
            </div>

            {/* Reporting Manager */}
            <div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Reporting Manager</h3>
                <div className="flex items-center gap-4 p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-semibold">
                        JD
                    </div>
                    <div>
                        <p className="font-medium text-neutral-900 dark:text-white">John Doe</p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">Engineering Manager</p>
                    </div>
                </div>
            </div>

            {/* Work Location */}
            <InfoItem icon={MapPin} label="Work Location" value={user?.jobDetails?.workLocation || 'Main Office'} />
        </motion.div>
    );
}

function DocumentsTab() {
    const { user, updateUser } = useAuthStore();
    const [isUploading, setIsUploading] = useState(false);
    const idProofRef = useRef<HTMLInputElement>(null);
    const certificatesRef = useRef<HTMLInputElement>(null);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'idProof' | 'certificates') => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file size (5MB)
        if (file.size > 5 * 1024 * 1024) {
            toast.error('File size must be less than 5MB');
            return;
        }

        setIsUploading(true);
        try {
            const data = type === 'idProof' ? { idProof: file } : { certificates: [file] };
            const response = await userService.uploadDocuments(user?._id || '', data);

            if (response.success) {
                updateUser({ documents: response.documents });
                toast.success('Document uploaded successfully');
            } else {
                toast.error(response.message || 'Failed to upload document');
            }
        } catch (error: any) {
            console.error('Document upload error:', error);
            // Toast is handled by api interceptor
        } finally {
            setIsUploading(false);
            if (idProofRef.current) idProofRef.current.value = '';
            if (certificatesRef.current) certificatesRef.current.value = '';
        }
    };

    const handleDeleteDocument = async (type: 'idProof' | 'certificate', url: string) => {
        if (!window.confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await userService.deleteDocument(user?._id || '', type, url);
            if (response.success) {
                updateUser({ documents: response.documents });
                toast.success('Document deleted successfully');
            } else {
                toast.error(response.message || 'Failed to delete document');
            }
        } catch (error: any) {
            console.error('Document deletion error:', error);
            // Error toast handled by api interceptor
        }
    };

    const documents = useMemo(() => {
        const docs: any[] = [];
        if (user?.documents?.idProof) {
            docs.push({
                id: 'id-proof',
                name: 'ID Proof',
                type: user.documents.idProof.toLowerCase().includes('.pdf') ? 'pdf' : 'image',
                url: user.documents.idProof,
                uploadedAt: 'N/A',
                size: 'N/A',
                docType: 'idProof' as const
            });
        }
        if (user?.documents?.certificates) {
            user.documents.certificates.forEach((cert, index) => {
                docs.push({
                    id: `cert-${index}`,
                    name: `Certificate ${index + 1}`,
                    type: cert.toLowerCase().includes('.pdf') ? 'pdf' : 'image',
                    url: cert,
                    uploadedAt: 'N/A',
                    size: 'N/A',
                    docType: 'certificate' as const
                });
            });
        }
        return docs;
    }, [user?.documents]);

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {/* Upload Section */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between bg-neutral-50 dark:bg-neutral-800/50 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-700">
                <div className="space-y-1">
                    <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Upload Documents</h3>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        Upload your ID proof and professional certificates (Max 5MB each)
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <input
                        ref={idProofRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => handleUpload(e, 'idProof')}
                        className="hidden"
                    />
                    <input
                        ref={certificatesRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => handleUpload(e, 'certificates')}
                        className="hidden"
                    />
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => idProofRef.current?.click()}
                        disabled={isUploading}
                        className="flex items-center gap-2 px-4 py-2 bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-white rounded-xl font-medium hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors disabled:opacity-50"
                    >
                        <Upload className="w-4 h-4" />
                        ID Proof
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => certificatesRef.current?.click()}
                        disabled={isUploading}
                        className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
                    >
                        {isUploading ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Upload className="w-4 h-4" />
                        )}
                        Certificates
                    </motion.button>
                </div>
            </div>

            {/* Documents Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {documents.map((doc) => (
                    <div
                        key={doc.id}
                        className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:shadow-md transition-all group"
                    >
                        <div className="flex items-start justify-between mb-3">
                            <div className={cn(
                                'w-12 h-12 rounded-xl flex items-center justify-center',
                                doc.type === 'pdf' ? 'bg-red-100 dark:bg-red-500/20' : 'bg-blue-100 dark:bg-blue-500/20'
                            )}>
                                <FileText className={cn(
                                    'w-6 h-6',
                                    doc.type === 'pdf' ? 'text-red-600 dark:text-red-400' : 'text-blue-600 dark:text-blue-400'
                                )} />
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <a
                                    href={doc.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
                                    title="View Document"
                                >
                                    <Eye className="w-4 h-4 text-neutral-500" />
                                </a>
                                <a
                                    href={doc.url.replace('/upload/', '/upload/fl_attachment/')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download={doc.name}
                                    className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
                                    title="Download Document"
                                >
                                    <Download className="w-4 h-4 text-neutral-500" />
                                </a>
                                <button
                                    onClick={() => handleDeleteDocument(doc.docType, doc.url)}
                                    className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 group/del transition-colors"
                                    title="Delete document"
                                >
                                    <Trash2 className="w-4 h-4 text-neutral-500 group-hover/del:text-red-600 transition-colors" />
                                </button>
                            </div>
                        </div>
                        <p className="font-medium text-neutral-900 dark:text-white truncate">{doc.name}</p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                            {doc.type.toUpperCase()} • Click to view
                        </p>
                    </div>
                ))}
            </div>

            {documents.length === 0 && (
                <div className="text-center py-12 bg-neutral-50 dark:bg-neutral-800/50 rounded-2xl border-2 border-dashed border-neutral-200 dark:border-neutral-700">
                    <FileText className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mx-auto mb-4" />
                    <p className="text-neutral-500 dark:text-neutral-400 font-medium">No documents uploaded yet</p>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">Upload your ID Proof and Certificates to get started</p>
                </div>
            )}
        </motion.div>
    );
}

function SettingsTab() {
    const { theme, setTheme } = useThemeStore();
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [isChangingPassword, setIsChangingPassword] = useState(false);

    const {
        register,
        handleSubmit,
        watch,
        reset,
        formState: { errors },
    } = useForm<ChangePasswordForm>({
        resolver: zodResolver(changePasswordSchema),
    });

    const newPassword = watch('newPassword', '');
    const passwordStrength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);

    const onPasswordChange = async (data: ChangePasswordForm) => {
        setIsChangingPassword(true);
        try {
            await authService.changePassword(data.currentPassword, data.newPassword);
            toast.success('Password changed successfully');
            reset();
        } catch {
            toast.error('Failed to change password');
        } finally {
            setIsChangingPassword(false);
        }
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
            {/* Theme Settings */}
            <div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Appearance</h3>
                <div className="grid grid-cols-3 gap-4">
                    {[
                        { id: 'light', label: 'Light', icon: Sun },
                        { id: 'dark', label: 'Dark', icon: Moon },
                        { id: 'system', label: 'System', icon: Monitor },
                    ].map((option) => (
                        <button
                            key={option.id}
                            onClick={() => setTheme(option.id as any)}
                            className={cn(
                                'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all',
                                theme === option.id
                                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10'
                                    : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600'
                            )}
                        >
                            <option.icon className={cn(
                                'w-6 h-6',
                                theme === option.id ? 'text-primary-600 dark:text-primary-400' : 'text-neutral-500'
                            )} />
                            <span className={cn(
                                'text-sm font-medium',
                                theme === option.id ? 'text-primary-600 dark:text-primary-400' : 'text-neutral-700 dark:text-neutral-300'
                            )}>
                                {option.label}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Notifications */}
            <div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Notifications</h3>
                <div className="space-y-4">
                    {[
                        { id: 'email', label: 'Email Notifications', desc: 'Receive updates via email' },
                        { id: 'push', label: 'Push Notifications', desc: 'Browser push notifications' },
                    ].map((item) => (
                        <div key={item.id} className="flex items-center justify-between p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50">
                            <div className="flex items-center gap-3">
                                <Bell className="w-5 h-5 text-neutral-500" />
                                <div>
                                    <p className="font-medium text-neutral-900 dark:text-white">{item.label}</p>
                                    <p className="text-sm text-neutral-500 dark:text-neutral-400">{item.desc}</p>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" defaultChecked className="sr-only peer" />
                                <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-primary-600"></div>
                            </label>
                        </div>
                    ))}
                </div>
            </div>

            {/* Change Password */}
            <div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Change Password</h3>
                <form onSubmit={handleSubmit(onPasswordChange)} className="space-y-4 max-w-md">
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Current Password
                        </label>
                        <div className="relative">
                            <input
                                {...register('currentPassword')}
                                type={showCurrentPassword ? 'text' : 'password'}
                                className="w-full px-4 py-2.5 pr-10 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                            <button
                                type="button"
                                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                            >
                                {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {errors.currentPassword && (
                            <p className="text-red-500 text-sm mt-1">{errors.currentPassword.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            New Password
                        </label>
                        <div className="relative">
                            <input
                                {...register('newPassword')}
                                type={showNewPassword ? 'text' : 'password'}
                                className="w-full px-4 py-2.5 pr-10 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNewPassword(!showNewPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                            >
                                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {newPassword && (
                            <div className="flex items-center gap-2 mt-2">
                                <div className="flex-1 h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                                    <div
                                        className={cn('h-full transition-all', passwordStrength.color)}
                                        style={{ width: `${(passwordStrength.score / 3) * 100}%` }}
                                    />
                                </div>
                                <span className="text-xs text-neutral-500">{passwordStrength.label}</span>
                            </div>
                        )}
                        {errors.newPassword && (
                            <p className="text-red-500 text-sm mt-1">{errors.newPassword.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Confirm New Password
                        </label>
                        <input
                            {...register('confirmPassword')}
                            type="password"
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                        {errors.confirmPassword && (
                            <p className="text-red-500 text-sm mt-1">{errors.confirmPassword.message}</p>
                        )}
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        disabled={isChangingPassword}
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
                    >
                        {isChangingPassword ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Lock className="w-4 h-4" />
                        )}
                        Change Password
                    </motion.button>
                </form>
            </div>
        </motion.div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function Profile() {
    const { user, updateUser } = useAuthStore();
    const [activeTab, setActiveTab] = useState<TabId>('personal');
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
    const avatarInputRef = useRef<HTMLInputElement>(null);

    const getInitials = () => {
        const first = user?.personalDetails?.firstName?.[0] || '';
        const last = user?.personalDetails?.lastName?.[0] || '';
        return (first + last).toUpperCase() || 'U';
    };

    const fullName = user
        ? `${user.personalDetails?.firstName || ''} ${user.personalDetails?.lastName || ''}`.trim() || 'User'
        : 'User';

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploadingAvatar(true);
        try {
            const response = await userService.uploadProfilePicture(user?._id || '', file);
            if (response.success) {
                updateUser({ profilePicture: response.profilePicture });
                toast.success('Profile picture updated');
            } else {
                toast.error(response.message || 'Failed to upload profile picture');
            }
        } catch (error: any) {
            console.error('Profile picture upload error:', error);
            // Toast is handled by api interceptor
        } finally {
            setIsUploadingAvatar(false);
            if (avatarInputRef.current) avatarInputRef.current.value = '';
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Cover & Avatar */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative"
            >
                {/* Cover Photo */}
                <div className="h-32 md:h-48 rounded-2xl bg-gradient-to-br from-primary-500 via-secondary-500 to-pink-500 overflow-hidden">
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml,...')] opacity-10" />
                </div>

                {/* Avatar */}
                <div className="absolute -bottom-12 left-6 md:left-8">
                    <div className="relative">
                        <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl border-4 border-white dark:border-neutral-900 bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-3xl md:text-4xl font-bold shadow-xl overflow-hidden">
                            {user?.profilePicture ? (
                                <img
                                    src={user.profilePicture}
                                    alt={fullName}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                getInitials()
                            )}
                            {isUploadingAvatar && (
                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                    <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                </div>
                            )}
                        </div>
                        <input
                            ref={avatarInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarUpload}
                            className="hidden"
                        />
                        <button
                            onClick={() => avatarInputRef.current?.click()}
                            className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary-600 text-white rounded-lg flex items-center justify-center hover:bg-primary-700 transition-colors shadow-lg"
                        >
                            <Camera className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </motion.div>

            {/* Name & Role */}
            <div className="pt-14 px-6 md:px-8">
                <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">
                    {fullName}
                </h1>
                <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                    {user?.jobDetails?.designation || 'Employee'} • {user?.jobDetails?.department || 'General'}
                </p>
            </div>

            {/* Tabs */}
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden shadow-sm">
                {/* Tab Navigation */}
                <div className="flex overflow-x-auto border-b border-neutral-200 dark:border-neutral-800">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;

                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={cn(
                                    'flex items-center gap-2 px-6 py-4 font-medium text-sm whitespace-nowrap transition-colors relative',
                                    isActive
                                        ? 'text-primary-600 dark:text-primary-400'
                                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                                )}
                            >
                                <Icon className="w-4 h-4" />
                                {tab.label}
                                {isActive && (
                                    <motion.div
                                        layoutId="activeTab"
                                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 dark:bg-primary-400"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Tab Content */}
                <div className="p-6">
                    <AnimatePresence mode="wait">
                        {activeTab === 'personal' && <PersonalDetailsTab key="personal" />}
                        {activeTab === 'job' && <JobInformationTab key="job" />}
                        {activeTab === 'documents' && <DocumentsTab key="documents" />}
                        {activeTab === 'settings' && <SettingsTab key="settings" />}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}
