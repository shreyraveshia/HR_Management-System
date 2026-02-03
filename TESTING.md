# Testing Checklist for Dayflow HRMS

## Pre-Test Setup

- [ ] Environment variables configured (`.env` files in client and server)
- [ ] MongoDB connected (check server logs for "MongoDB Connected")
- [ ] Both frontend and backend running (`npm run dev`)
- [ ] Admin account created (`npm run create-admin`)
- [ ] Email configuration tested (`npm run test-email`)

## Database Tests

- [ ] Run cleanup script: `npm run cleanup`
- [ ] Verify all collections are empty (use MongoDB Compass)
- [ ] Create admin account: `npm run create-admin`
- [ ] Verify admin exists in database

## Authentication Tests

- [ ] Login as admin with correct credentials → Should succeed
- [ ] Login with wrong password → Should show error toast
- [ ] Login with non-existent email → Should show error toast
- [ ] Logout → Should clear token and redirect to login
- [ ] Try accessing `/admin` without login → Should redirect to `/signin`
- [ ] Try accessing `/dashboard` without login → Should redirect to `/signin`
- [ ] Session persistence: Login, refresh page → Should stay logged in

## Socket.io Connection Tests

- [ ] Login as admin
- [ ] Open browser console (F12)
- [ ] Check for: "✅ Socket connected!"
- [ ] Check for connection indicator (green dot with "Live" text in header)
- [ ] Logout and login again
- [ ] Verify socket reconnects automatically
- [ ] Check console for "📡 Joined admin room" message

## Employee Management Tests (as Admin)

### Create Employee
- [ ] Go to `/admin/employees`
- [ ] Click "Add Employee" button
- [ ] Fill form with real data (use your own email for testing)
- [ ] Submit form
- [ ] Verify:
  - [ ] Success toast appears
  - [ ] Employee appears in table
  - [ ] Welcome email received (check your email inbox)
  - [ ] Employee exists in database (check MongoDB)

### Edit Employee
- [ ] Click employee row → Edit
- [ ] Change some details (name, department, etc.)
- [ ] Save changes
- [ ] Verify changes persisted in table
- [ ] Refresh page → Verify data still there

### Search & Filter
- [ ] Search for employee by name → Should filter correctly
- [ ] Filter by department → Should filter correctly
- [ ] Clear filters → Should show all employees

## Real-Time Leave Flow Test (THE BIG ONE!)

**Setup:**
- Open two browser windows side-by-side
- Window 1: Admin logged in at `/admin/leaves`
- Window 2: Employee logged in at `/leaves`

### Employee Applies for Leave (Window 2)

- [ ] Go to "My Leaves" page
- [ ] Click "Apply for Leave" button
- [ ] Fill form:
  - Leave Type: Paid Leave
  - Start Date: Tomorrow
  - End Date: 3 days from now
  - Reason: "Family event"
- [ ] Submit form
- [ ] Verify:
  - [ ] Success toast appears
  - [ ] Leave appears in "My Leaves" table with "Pending" status
  - [ ] Leave balance reduced (check balance cards at top)

### Admin Receives Real-Time Notification (Window 1)

**WITHOUT REFRESHING Window 1:**
- [ ] Toast notification appears: "New leave request from [Employee Name]"
- [ ] Notification bell badge increments (+1)
- [ ] Click notification bell → See new notification in dropdown
- [ ] Leave request appears in "Pending" tab automatically
- [ ] All leave details are correct (dates, reason, employee name)

### Admin Approves Leave (Window 1)

- [ ] Click "Approve" button on the leave request
- [ ] Add comment: "Approved. Have a great time!"
- [ ] Submit approval
- [ ] Verify:
  - [ ] Success toast appears
  - [ ] Leave status changes to "Approved" in the table

### Employee Receives Real-Time Update (Window 2)

**WITHOUT REFRESHING Window 2:**
- [ ] Success toast appears: "Your leave request has been approved!"
- [ ] Notification bell badge increments (+1)
- [ ] Leave status changes from "Pending" to "Approved" in the table (LIVE UPDATE!)
- [ ] Admin's comment is visible

### Verify Persistence

- [ ] Refresh both windows
- [ ] Verify:
  - [ ] Leave still shows "Approved" status
  - [ ] Admin comments still visible
  - [ ] Leave balance permanently reduced
- [ ] Check employee email:
  - [ ] Approval email received
  - [ ] Contains all leave details and admin comments

## Attendance Tests

### Employee Check-In/Check-Out

- [ ] Login as employee
- [ ] Go to Dashboard
- [ ] Click "Check In" button
- [ ] Allow location permission (if prompted)
- [ ] Verify:
  - [ ] Success toast appears
  - [ ] Status changes to "Checked In"
  - [ ] Work hours counter starts (shows elapsed time)
  - [ ] Check-out button becomes available
- [ ] Wait 1-2 minutes
- [ ] Click "Check Out" button
- [ ] Verify:
  - [ ] Success toast appears
  - [ ] Work hours calculated and displayed
  - [ ] Attendance record saved

### Admin View Attendance

- [ ] Login as admin
- [ ] Go to `/admin/attendance`
- [ ] Filter by today's date
- [ ] Verify employee's attendance record shows with correct times
- [ ] Click "Mark Attendance" (manual entry)
- [ ] Mark another employee as present
- [ ] Verify it appears in the attendance table

### Real-Time Attendance Updates

- [ ] Open two windows (Admin + Employee)
- [ ] Employee checks in
- [ ] Admin window (WITHOUT REFRESH) should show:
  - [ ] Toast notification about attendance
  - [ ] Updated attendance count in stats

## Dashboard Tests

### Employee Dashboard

- [ ] Login as employee
- [ ] Go to `/dashboard`
- [ ] Verify all stats cards load:
  - [ ] Total Leaves
  - [ ] Leaves Taken
  - [ ] Leaves Remaining
  - [ ] Attendance Percentage
- [ ] Verify attendance widget shows today's status
- [ ] Verify recent activity timeline shows actions

### Admin Dashboard

- [ ] Login as admin
- [ ] Go to `/admin`
- [ ] Verify all stats cards load:
  - [ ] Total Employees
  - [ ] Present Today
  - [ ] On Leave
  - [ ] Pending Requests
- [ ] Verify quick actions work
- [ ] Verify charts/graphs render correctly

## Performance Tests

- [ ] Load employee list with 20+ employees → Should load in < 2 seconds
- [ ] Switch between tabs → Should be instant (data cached)
- [ ] Apply filters → Should filter immediately (no lag)
- [ ] Pagination → Should work smoothly
- [ ] Refresh page → Data should load from cache first, then revalidate

## React Query Caching Tests

- [ ] Navigate to employee list
- [ ] Wait for data to load
- [ ] Navigate away (to dashboard)
- [ ] Navigate back to employee list
- [ ] Verify: Data shows instantly from cache
- [ ] Open React Query DevTools (bottom-right corner)
- [ ] Verify queries are cached and show stale/fresh status

## Mobile Responsiveness Tests

- [ ] Open in mobile view (DevTools → Toggle device toolbar, or resize browser)
- [ ] Test on different screen sizes:
  - [ ] Mobile (375px)
  - [ ] Tablet (768px)
  - [ ] Desktop (1024px+)
- [ ] Verify:
  - [ ] Sidebar collapses to hamburger menu on mobile
  - [ ] Tables scroll horizontally on small screens
  - [ ] Buttons are touch-friendly (adequate size)
  - [ ] Forms work properly and inputs are accessible
  - [ ] Modals fit screen and are scrollable
  - [ ] All text is readable (no overflow)

## Dark Mode Tests

- [ ] Toggle dark mode (click theme toggle in header)
- [ ] Navigate through all pages
- [ ] Verify:
  - [ ] All text is readable
  - [ ] All components have proper dark mode styles
  - [ ] No white flashes or unstyled elements
  - [ ] Charts/graphs adapt to dark mode
  - [ ] Modals and dropdowns have dark backgrounds

## Error Handling Tests

### Network Errors

- [ ] Stop backend server (`Ctrl+C` in server terminal)
- [ ] Try any action in frontend (e.g., load employees)
- [ ] Verify:
  - [ ] Error toast shows: "Network error. Please check your connection."
  - [ ] ErrorState component displays with retry button
  - [ ] No console errors about unhandled promises
- [ ] Start backend again
- [ ] Click retry button
- [ ] Verify: Connection restored, data loads successfully

### Validation Errors

- [ ] Try to create employee with invalid email
- [ ] Verify: Toast shows "email: Invalid email format"
- [ ] Try to create employee with duplicate email
- [ ] Verify: Toast shows "email already exists"
- [ ] Submit form with missing required fields
- [ ] Verify: Field-specific error messages appear

### Authentication Errors

- [ ] Manually delete token from localStorage (DevTools → Application → Local Storage)
- [ ] Try to access protected route
- [ ] Verify: Redirects to `/signin` with "Session expired" toast

## Email Tests

- [ ] Run: `npm run test-email`
- [ ] Verify test email received
- [ ] Create new employee
- [ ] Verify welcome email received with:
  - [ ] Employee name
  - [ ] Login credentials (email + temporary password)
  - [ ] Security warning to change password
  - [ ] Getting started instructions
- [ ] Approve a leave request
- [ ] Verify approval email received with:
  - [ ] Leave details
  - [ ] Admin comments
  - [ ] Approval status

## Loading States Tests

- [ ] Slow down network (DevTools → Network → Throttling → Slow 3G)
- [ ] Navigate to employee list
- [ ] Verify: Skeleton loaders appear (not blank screen)
- [ ] Wait for data to load
- [ ] Verify: Smooth transition from skeleton to actual data
- [ ] Submit a form
- [ ] Verify: Button shows loading spinner and "Saving..." text
- [ ] Reset network speed

## Empty States Tests

- [ ] Login with new employee account (no leaves applied)
- [ ] Go to "My Leaves"
- [ ] Verify: EmptyState component shows with:
  - [ ] Icon (Calendar)
  - [ ] Title: "No leave requests yet"
  - [ ] Description with helpful text
  - [ ] "Apply for Leave" button
- [ ] Go to admin leaves page
- [ ] Filter to show only rejected leaves (if none exist)
- [ ] Verify: Appropriate empty state shows

## Browser Console Tests

- [ ] Open browser console (F12)
- [ ] Navigate through entire application
- [ ] Verify:
  - [ ] No red errors in console
  - [ ] No unhandled promise rejections
  - [ ] No 404 errors for resources
  - [ ] Socket.io connection logs are clean

## Final Verification Checklist

- [ ] All features work without console errors
- [ ] All data persists after page refresh
- [ ] Real-time updates work bidirectionally (admin ↔ employee)
- [ ] Emails are being sent successfully
- [ ] No broken UI elements or layout issues
- [ ] Dark mode works properly across all pages
- [ ] All forms validate correctly
- [ ] All success/error messages are clear and helpful
- [ ] Loading states appear for all async operations
- [ ] Empty states show when no data is available
- [ ] Error states show with retry options
- [ ] Mobile responsiveness works on all screen sizes

---

## Troubleshooting Guide

### If Tests Fail

1. **Check Browser Console** (F12 → Console tab)
   - Look for red errors
   - Check network tab for failed requests

2. **Check Server Terminal**
   - Look for error messages
   - Verify MongoDB connection message
   - Check for Socket.io connection logs

3. **Check MongoDB Connection**
   - Verify MongoDB is running
   - Check connection string in `.env`
   - Use MongoDB Compass to verify data

4. **Check Socket.io Connection**
   - Look for "Socket connected" in console
   - Verify green "Live" indicator in header
   - Check server logs for socket events

5. **Check Environment Variables**
   - Verify all required variables in `server/.env`
   - Verify `VITE_API_URL` in `client/.env`
   - Restart servers after changing `.env`

### Common Issues

**Issue: "Cannot connect to MongoDB"**
- Solution: Start MongoDB service, verify connection string

**Issue: "Socket not connecting"**
- Solution: Check CORS settings, verify Socket.io port

**Issue: "Email not sending"**
- Solution: Run `npm run test-email`, check SMTP credentials

**Issue: "Real-time updates not working"**
- Solution: Check Socket.io connection, verify event listeners

**Issue: "401 Unauthorized errors"**
- Solution: Clear localStorage, login again

---

## Success Criteria

✅ **All checkboxes above are checked**
✅ **Zero console errors**
✅ **Real-time updates work perfectly**
✅ **Data persists across refreshes**
✅ **Emails are being sent**
✅ **Multi-user scenarios work correctly**
✅ **Mobile responsive on all devices**
✅ **Dark mode works everywhere**
✅ **All loading/empty/error states display correctly**

---

## Production Readiness Checklist

Before deploying to production:

- [ ] All tests above pass
- [ ] Environment variables set for production
- [ ] MongoDB Atlas connection configured
- [ ] Email service configured (production SMTP)
- [ ] Build command runs successfully: `npm run build`
- [ ] Production build tested: `npm start`
- [ ] Security headers configured (Helmet)
- [ ] Rate limiting enabled
- [ ] CORS configured for production domain
- [ ] SSL/TLS certificate installed
- [ ] Database backups configured
- [ ] Error logging/monitoring set up (optional: Sentry)
- [ ] Performance monitoring (optional: New Relic)

---

## Next Steps After Testing

1. **Document any bugs found** - Create a list of issues to fix
2. **Fix critical bugs** - Address any blocking issues
3. **Optimize performance** - If any tests show slowness
4. **Update documentation** - Add any missing setup steps
5. **Prepare for deployment** - Follow production readiness checklist

---

**RUN THIS CHECKLIST AND REPORT WHICH TESTS FAIL!**

Good luck with testing! 🚀
