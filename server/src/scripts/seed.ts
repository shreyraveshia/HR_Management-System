// @ts-nocheck
/**
 * Database Seeder Script
 * Seeds the database with demo data for development/testing
 * 
 * Creates:
 * - 1 Admin user
 * - 1 HR user  
 * - 20 Employee users
 * - 30 days of attendance records
 * - Sample leave requests
 * - Sample salary records
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from '../models/User.model';
import Attendance from '../models/Attendance.model';
import Leave from '../models/Leave.model';
import Salary from '../models/Salary.model';

// Load environment variables
dotenv.config();

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dayflow-hrms';

// Helper functions
const hashPassword = async (password: string): Promise<string> => {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
};

const getRandomDate = (start: Date, end: Date): Date => {
    return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

const getRandomItem = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Seed data
const departments = ['Engineering', 'HR', 'Sales', 'Marketing', 'Finance', 'Operations'];
const designations: Record<string, string[]> = {
    Engineering: ['Senior Developer', 'Junior Developer', 'Tech Lead', 'DevOps Engineer', 'QA Engineer', 'Full Stack Developer'],
    HR: ['HR Manager', 'HR Executive', 'Recruiter', 'HR Coordinator'],
    Sales: ['Sales Manager', 'Sales Executive', 'Sales Representative', 'Account Manager'],
    Marketing: ['Marketing Manager', 'Marketing Executive', 'Content Writer', 'SEO Specialist', 'Brand Manager'],
    Finance: ['Finance Manager', 'Accountant', 'Financial Analyst', 'Payroll Specialist'],
    Operations: ['Operations Manager', 'Operations Executive', 'Facility Manager', 'Admin Executive'],
};

const employeeData = [
    { firstName: 'Rajesh', lastName: 'Kumar', department: 'Engineering', salary: 75000 },
    { firstName: 'Priya', lastName: 'Sharma', department: 'Engineering', salary: 85000 },
    { firstName: 'Amit', lastName: 'Patel', department: 'Sales', salary: 55000 },
    { firstName: 'Sneha', lastName: 'Gupta', department: 'Marketing', salary: 60000 },
    { firstName: 'Vikram', lastName: 'Singh', department: 'Finance', salary: 70000 },
    { firstName: 'Ananya', lastName: 'Reddy', department: 'Engineering', salary: 65000 },
    { firstName: 'Rahul', lastName: 'Mehta', department: 'Engineering', salary: 90000 },
    { firstName: 'Kavita', lastName: 'Nair', department: 'HR', salary: 55000 },
    { firstName: 'Suresh', lastName: 'Iyer', department: 'Sales', salary: 50000 },
    { firstName: 'Deepa', lastName: 'Joshi', department: 'Operations', salary: 48000 },
    { firstName: 'Arjun', lastName: 'Verma', department: 'Engineering', salary: 72000 },
    { firstName: 'Meera', lastName: 'Chopra', department: 'Marketing', salary: 58000 },
    { firstName: 'Karan', lastName: 'Malhotra', department: 'Sales', salary: 62000 },
    { firstName: 'Ritu', lastName: 'Saxena', department: 'Finance', salary: 65000 },
    { firstName: 'Varun', lastName: 'Kapoor', department: 'Engineering', salary: 78000 },
    { firstName: 'Nisha', lastName: 'Bhat', department: 'HR', salary: 52000 },
    { firstName: 'Sanjay', lastName: 'Tiwari', department: 'Operations', salary: 45000 },
    { firstName: 'Pooja', lastName: 'Agarwal', department: 'Marketing', salary: 56000 },
    { firstName: 'Nikhil', lastName: 'Rao', department: 'Engineering', salary: 82000 },
    { firstName: 'Swati', lastName: 'Pillai', department: 'Sales', salary: 58000 },
];

// Store salaries for later use
const userSalaries: Map<string, number> = new Map();

async function seedUsers(): Promise<mongoose.Types.ObjectId[]> {
    console.log('🌱 Seeding users...');

    const rawPassword = 'password123';
    const userIds: mongoose.Types.ObjectId[] = [];

    // Create admin user
    const admin = await User.create({
        email: 'admin@dayflow.com',
        password: rawPassword, // Model pre-save hook will hash this
        role: 'admin',
        employeeId: 'EMP001',
        personalDetails: {
            firstName: 'Admin',
            lastName: 'User',
            dateOfBirth: new Date('1985-01-15'),
            gender: 'male',
            phone: '9876543210',
            address: {
                street: '123 Admin Street',
                city: 'Mumbai',
                state: 'Maharashtra',
                pincode: '400001',
                country: 'India',
            },
        },
        jobDetails: {
            department: 'Admin',
            designation: 'System Administrator',
            joiningDate: new Date('2020-01-01'),
            employmentType: 'full-time',
            reportingManager: null,
            workLocation: 'Mumbai Office',
            shift: 'morning',
        },
        leaveBalance: {
            paid: 20,
            sick: 10,
            casual: 10,
            unpaid: 0,
        },
        isVerified: true,
    });
    userIds.push(admin._id as mongoose.Types.ObjectId);
    userSalaries.set(admin._id.toString(), 100000);
    console.log('  ✅ Created admin user: admin@dayflow.com');

    // Create HR user
    const hr = await User.create({
        email: 'hr@dayflow.com',
        password: rawPassword,
        role: 'hr',
        employeeId: 'EMP002',
        personalDetails: {
            firstName: 'HR',
            lastName: 'Manager',
            dateOfBirth: new Date('1988-05-20'),
            gender: 'female',
            phone: '9876543211',
            address: {
                street: '456 HR Avenue',
                city: 'Mumbai',
                state: 'Maharashtra',
                pincode: '400002',
                country: 'India',
            },
        },
        jobDetails: {
            department: 'HR',
            designation: 'HR Manager',
            joiningDate: new Date('2020-06-01'),
            employmentType: 'full-time',
            reportingManager: admin._id,
            workLocation: 'Mumbai Office',
            shift: 'morning',
        },
        leaveBalance: {
            paid: 18,
            sick: 8,
            casual: 8,
            unpaid: 0,
        },
        isVerified: true,
    });
    userIds.push(hr._id as mongoose.Types.ObjectId);
    userSalaries.set(hr._id.toString(), 80000);
    console.log('  ✅ Created HR user: hr@dayflow.com');

    // Create 20 employee users
    for (let i = 0; i < employeeData.length; i++) {
        const emp = employeeData[i];
        const dept = emp.department;
        const designation = getRandomItem(designations[dept]);
        const email = `${emp.firstName.toLowerCase()}.${emp.lastName.toLowerCase()}@dayflow.com`;

        const user = await User.create({
            email,
            password: rawPassword,
            role: 'employee',
            employeeId: `EMP${String(i + 3).padStart(3, '0')}`,
            personalDetails: {
                firstName: emp.firstName,
                lastName: emp.lastName,
                dateOfBirth: getRandomDate(new Date('1985-01-01'), new Date('2000-12-31')),
                gender: i % 2 === 0 ? 'male' : 'female',
                phone: `98765432${String(12 + i).padStart(2, '0')}`,
                address: {
                    street: `${100 + i} Employee Street`,
                    city: 'Mumbai',
                    state: 'Maharashtra',
                    pincode: `400${String(10 + i).slice(-3).padStart(3, '0')}`,
                    country: 'India',
                },
            },
            jobDetails: {
                department: emp.department,
                designation,
                joiningDate: getRandomDate(new Date('2021-01-01'), new Date('2024-06-01')),
                employmentType: 'full-time',
                reportingManager: hr._id,
                workLocation: 'Mumbai Office',
                shift: 'morning',
            },
            leaveBalance: {
                paid: 15 + Math.floor(Math.random() * 6),
                sick: 8 + Math.floor(Math.random() * 4),
                casual: 6 + Math.floor(Math.random() * 4),
                unpaid: 0,
            },
            isVerified: true,
        });
        userIds.push(user._id as mongoose.Types.ObjectId);
        userSalaries.set(user._id.toString(), emp.salary);
        console.log(`  ✅ Created employee: ${email}`);
    }

    return userIds;
}

async function seedAttendance(userIds: mongoose.Types.ObjectId[]): Promise<void> {
    console.log('\n🌱 Seeding attendance records (30 days)...');

    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - 30); // Last 30 days

    let totalRecords = 0;

    for (const userId of userIds) {
        const records = [];
        const currentDate = new Date(startDate);

        while (currentDate <= today) {
            const dayOfWeek = currentDate.getDay();

            // Skip weekends
            if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                const isPresent = Math.random() > 0.1; // 90% attendance rate
                const isLate = Math.random() > 0.8; // 20% late rate

                if (isPresent) {
                    const checkInHour = isLate ? 9 + Math.floor(Math.random() * 2) : 8 + Math.floor(Math.random() * 1);
                    const checkInMinute = Math.floor(Math.random() * 60);
                    const checkIn = new Date(currentDate);
                    checkIn.setHours(checkInHour, checkInMinute, 0, 0);

                    const checkOutHour = 17 + Math.floor(Math.random() * 2);
                    const checkOutMinute = Math.floor(Math.random() * 60);
                    const checkOut = new Date(currentDate);
                    checkOut.setHours(checkOutHour, checkOutMinute, 0, 0);

                    const workHours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);

                    records.push({
                        userId,
                        date: new Date(currentDate),
                        checkIn,
                        checkOut,
                        status: 'present',
                        isLate,
                        workHours: Math.round(workHours * 100) / 100,
                        remarks: isLate ? 'Late arrival' : undefined,
                    });
                } else {
                    records.push({
                        userId,
                        date: new Date(currentDate),
                        status: 'absent',
                        isLate: false,
                        workHours: 0,
                        remarks: 'Absent',
                    });
                }
            }

            currentDate.setDate(currentDate.getDate() + 1);
        }

        if (records.length > 0) {
            await Attendance.insertMany(records);
            totalRecords += records.length;
        }
    }

    console.log(`  ✅ Created ${totalRecords} attendance records`);
}

async function seedLeaves(userIds: mongoose.Types.ObjectId[]): Promise<void> {
    console.log('\n🌱 Seeding leave requests...');

    const leaveTypes = ['paid', 'sick', 'casual'];
    const statuses = ['pending', 'approved', 'rejected'];
    const reasons = [
        'Family event celebration',
        'Medical doctor appointment',
        'Personal work errands',
        'Vacation and travel',
        'Home renovation work',
        'Family emergency situation',
        'Festival celebration leave',
        'Wedding ceremony attendance',
        'Annual health checkup',
        'Personal emergency leave',
    ];

    let totalLeaves = 0;

    // Skip admin (first user), create leaves for HR and employees
    for (let i = 1; i < userIds.length; i++) {
        const numLeaves = 2 + Math.floor(Math.random() * 4); // 2-5 leaves per employee

        for (let j = 0; j < numLeaves; j++) {
            const startDate = getRandomDate(new Date('2024-01-01'), new Date());
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + Math.floor(Math.random() * 4)); // 0-3 days

            const status = getRandomItem(statuses);

            await Leave.create({
                userId: userIds[i],
                leaveType: getRandomItem(leaveTypes),
                startDate,
                endDate,
                totalDays: Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1,
                reason: getRandomItem(reasons),
                status,
                appliedOn: new Date(startDate.getTime() - 7 * 24 * 60 * 60 * 1000), // Applied 7 days before
                reviewedBy: status !== 'pending' ? userIds[0] : undefined, // Admin reviews
                reviewedOn: status !== 'pending' ? new Date() : undefined,
                adminComments: status === 'rejected' ? 'Request not approved due to project deadline' : undefined,
            });
            totalLeaves++;
        }
    }

    console.log(`  ✅ Created ${totalLeaves} leave requests`);
}

async function seedSalaries(userIds: mongoose.Types.ObjectId[]): Promise<void> {
    console.log('\n🌱 Seeding salary records...');

    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;
    let totalRecords = 0;

    for (const userId of userIds) {
        // Get salary from stored map
        const basicSalary = userSalaries.get(userId.toString()) || 50000;
        const hraValue = Math.round(basicSalary * 0.4);

        // Create salary records for last 3 months
        for (let i = 0; i < 3; i++) {
            let month = currentMonth - i;
            let year = currentYear;

            if (month <= 0) {
                month += 12;
                year -= 1;
            }

            const medicalAllowance = 2500;
            const transportAllowance = 2000;
            const otherAllowances = 500;
            const grossSalary = basicSalary + hraValue + medicalAllowance + transportAllowance + otherAllowances;

            const providentFund = Math.round(basicSalary * 0.12);
            const professionalTax = 200;
            const incomeTax = grossSalary > 50000 ? Math.round(grossSalary * 0.1) : 0;
            const totalDeductions = providentFund + professionalTax + incomeTax;
            const netSalary = grossSalary - totalDeductions;

            await Salary.create({
                userId,
                month,
                year,
                components: {
                    basicSalary,
                    houseRentAllowance: hraValue,
                    medicalAllowance,
                    transportAllowance,
                    otherAllowances,
                },
                deductions: {
                    providentFund,
                    professionalTax,
                    incomeTax,
                    otherDeductions: 0,
                },
                attendanceDetails: {
                    totalWorkingDays: 22,
                    presentDays: 20 + Math.floor(Math.random() * 3),
                    absentDays: Math.floor(Math.random() * 2),
                    paidLeaveDays: Math.floor(Math.random() * 2),
                    unpaidLeaveDays: 0,
                },
                grossSalary,
                netSalary,
                paymentStatus: i === 0 ? 'pending' : 'paid',
                paymentDate: i === 0 ? undefined : new Date(year, month - 1, 28),
                paymentMethod: i === 0 ? undefined : 'bank-transfer',
                remarks: i === 0 ? undefined : 'Salary processed',
            });
            totalRecords++;
        }
    }

    console.log(`  ✅ Created ${totalRecords} salary records`);
}

async function clearDatabase(): Promise<void> {
    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Attendance.deleteMany({});
    await Leave.deleteMany({});
    await Salary.deleteMany({});
    console.log('  ✅ Database cleared\n');
}

async function seed(): Promise<void> {
    try {
        console.log('\n' + '='.repeat(50));
        console.log('🚀 DAYFLOW HRMS - Database Seeder');
        console.log('='.repeat(50) + '\n');
        console.log(`📦 Connecting to: ${MONGODB_URI}\n`);

        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Clear existing data
        await clearDatabase();

        // Seed data
        const userIds = await seedUsers();
        await seedAttendance(userIds);
        await seedLeaves(userIds);
        await seedSalaries(userIds);

        console.log('\n' + '='.repeat(50));
        console.log('✅ DATABASE SEEDING COMPLETED!');
        console.log('='.repeat(50));
        console.log('\n📋 Default Login Credentials:');
        console.log('   ┌─────────────────────────────────────────────────┐');
        console.log('   │ Role     │ Email                    │ Password    │');
        console.log('   ├─────────────────────────────────────────────────┤');
        console.log('   │ Admin    │ admin@dayflow.com        │ password123 │');
        console.log('   │ HR       │ hr@dayflow.com           │ password123 │');
        console.log('   │ Employee │ rajesh.kumar@dayflow.com │ password123 │');
        console.log('   └─────────────────────────────────────────────────┘');
        console.log('\n📊 Summary:');
        console.log('   • 1 Admin user');
        console.log('   • 1 HR user');
        console.log('   • 20 Employee users');
        console.log('   • 30 days of attendance records');
        console.log('   • Sample leave requests');
        console.log('   • Sample salary records (3 months)');
        console.log('\n');

    } catch (error) {
        console.error('\n❌ Error seeding database:', error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        console.log('📤 Disconnected from MongoDB\n');
        process.exit(0);
    }
}

// Run seeder
seed();
