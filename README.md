# Dayflow HRMS

A comprehensive, production-ready Human Resource Management System built with the MERN stack.

![Dayflow HRMS](https://via.placeholder.com/800x400?text=Dayflow+HRMS)

## ✨ Features

- **Employee Management** - Add, edit, view, and manage employee profiles
- **Attendance Tracking** - Real-time clock in/out with Socket.io
- **Leave Management** - Request, approve, and track leaves
- **Payroll** - Basic payroll processing and reports
- **Dashboard** - Analytics and insights with interactive charts
- **Role-Based Access** - Admin, HR, and Employee roles
- **Dark Mode** - Beautiful dark theme support

## 🛠️ Tech Stack

### Frontend
- React 18 + TypeScript + Vite
- Tailwind CSS + shadcn/ui
- Zustand (State Management)
- React Query (Data Fetching)
- React Hook Form + Zod (Forms)
- Framer Motion (Animations)
- Recharts (Charts)
- Socket.io Client (Real-time)

### Backend
- Node.js + Express.js + TypeScript
- MongoDB + Mongoose
- JWT + bcrypt (Authentication)
- Socket.io (Real-time)
- Nodemailer (Emails)
- Multer + Cloudinary (File Uploads)

## 📦 Installation

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/dayflow-hrms.git
   cd dayflow-hrms
   ```

2. **Install all dependencies**
   ```bash
   npm run install-all
   ```

3. **Configure environment variables**
   
   Create `.env` files in both `client/` and `server/` directories:

   **server/.env**
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/dayflow
   JWT_SECRET=your_super_secret_jwt_key
   JWT_EXPIRE=7d
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password
   CLIENT_URL=http://localhost:5173
   ```

   **client/.env**
   ```env
   VITE_API_URL=http://localhost:5000/api
   VITE_SOCKET_URL=http://localhost:5000
   ```

4. **Start development servers**
   ```bash
   npm run dev
   ```

   This starts both client (port 5173) and server (port 5000) concurrently.

## 🚀 Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start both client and server in dev mode |
| `npm run dev:client` | Start only the client |
| `npm run dev:server` | Start only the server |
| `npm run build` | Build both for production |
| `npm run start` | Start production server |
| `npm run install-all` | Install all dependencies |

## 📁 Project Structure

```
dayflow-hrms/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom hooks
│   │   ├── store/          # Zustand stores
│   │   ├── services/       # API services
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Utility functions
│   └── ...
├── server/                 # Express Backend
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Request handlers
│   │   ├── middlewares/    # Custom middlewares
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # API routes
│   │   ├── socket/         # Socket.io handlers
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Utility functions
│   └── ...
├── package.json            # Root package.json
└── README.md
```

## 🔐 API Documentation

Base URL: `http://localhost:5000/api`

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/me` - Get current user
- `POST /auth/logout` - Logout user

### Employees
- `GET /employees` - Get all employees
- `GET /employees/:id` - Get employee by ID
- `POST /employees` - Create employee
- `PUT /employees/:id` - Update employee
- `DELETE /employees/:id` - Delete employee

### Attendance
- `POST /attendance/check-in` - Check in
- `POST /attendance/check-out` - Check out
- `GET /attendance` - Get attendance records

### Leaves
- `GET /leaves` - Get all leaves
- `POST /leaves` - Request leave
- `PUT /leaves/:id` - Update leave status

## 🌐 Deployment

### Backend (Render/Railway)
1. Set environment variables
2. Build command: `cd server && npm install && npm run build`
3. Start command: `cd server && npm start`

### Frontend (Vercel/Netlify)
1. Root directory: `client`
2. Build command: `npm run build`
3. Output directory: `dist`

## 📄 License

MIT License - feel free to use this project for your own purposes.

---

Built with ❤️ for the hackathon
