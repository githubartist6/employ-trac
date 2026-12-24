# HRMS - Human Resource Management System
## Comprehensive Application Documentation

---

## Table of Contents

1. [Application Overview](#application-overview)
2. [System Architecture](#system-architecture)
3. [Core Features](#core-features)
4. [Technology Stack](#technology-stack)
5. [Installation & Setup](#installation--setup)
6. [Frontend Architecture](#frontend-architecture)
7. [Backend Architecture](#backend-architecture)
8. [API Endpoints](#api-endpoints)
9. [Database Schema](#database-schema)
10. [Authentication & Security](#authentication--security)
11. [Real-time Features](#real-time-features)
12. [User Roles & Permissions](#user-roles--permissions)
13. [Key Workflows](#key-workflows)
14. [Development Guidelines](#development-guidelines)

---

## Application Overview

The HRMS (Human Resource Management System) is a comprehensive full-stack mobile application designed to streamline and modernize human resource operations within organizations. The application provides a unified platform for employees to manage their work-related activities and for administrators to oversee organizational HR operations.

### Primary Objectives

- **Centralize HR Operations**: Consolidate all HR-related activities into a single platform
- **Improve Employee Experience**: Provide intuitive interfaces for employees to self-serve HR functions
- **Enhance Administrative Efficiency**: Enable admins to manage employees and workflows with minimal manual intervention
- **Real-time Communication**: Maintain instant communication between employees and admins through notifications
- **Data-Driven Insights**: Offer analytics and reporting capabilities for informed decision-making

### Application Scope

The HRMS covers the complete employee lifecycle including onboarding, daily operations, leave management, attendance tracking, expense management, and performance reporting. It serves as a centralized hub for all HR-related transactions and communications within an organization.

---

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────┐
│         HRMS Mobile Application (React Native)      │
│  ┌───────────────────────────────────────────────┐  │
│  │  User Interface Layer (TypeScript Components) │  │
│  │  ├─ Employee Dashboard                        │  │
│  │  ├─ Admin Dashboard                           │  │
│  │  ├─ Leave Management                          │  │
│  │  └─ Other HR Modules                          │  │
│  └───────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────┐  │
│  │     State Management & API Integration       │  │
│  │     (React Hooks, Axios, AsyncStorage)       │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
                         ↕ (HTTP/WebSocket)
┌─────────────────────────────────────────────────────┐
│         Backend API Server (Node.js/Express)        │
│  ┌───────────────────────────────────────────────┐  │
│  │        Route Layer (Express Routes)           │  │
│  │  ├─ Admin Routes                              │  │
│  │  ├─ Employee Routes                           │  │
│  │  ├─ Leave Routes                              │  │
│  │  ├─ Attendance Routes                         │  │
│  │  └─ Other Resource Routes                     │  │
│  └───────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────┐  │
│  │    Controller Layer (Business Logic)          │  │
│  │  ├─ Process Requests                          │  │
│  │  ├─ Validate Inputs                           │  │
│  │  └─ Coordinate Services                       │  │
│  └───────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────┐  │
│  │   Service Layer (Core Business Logic)         │  │
│  │  ├─ Leave Processing                          │  │
│  │  ├─ Attendance Management                     │  │
│  │  ├─ Reimbursement Handling                    │  │
│  │  └─ Data Transformation                       │  │
│  └───────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────┐  │
│  │    Middleware Layer (Cross-cutting Concerns)  │  │
│  │  ├─ Authentication                            │  │
│  │  ├─ File Upload Handling                      │  │
│  │  ├─ Error Handling                            │  │
│  │  └─ Logging                                   │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
                         ↕ (Mongoose ODM)
┌─────────────────────────────────────────────────────┐
│    MongoDB Database (Data Persistence Layer)        │
│  ├─ Employee Collection                            │
│  ├─ Leave Collection                               │
│  ├─ Attendance Collection                          │
│  ├─ Reimbursement Collection                       │
│  ├─ Daily Report Collection                        │
│  ├─ Notification Collection                        │
│  ├─ Task Collection                                │
│  └─ Admin Collection                               │
└─────────────────────────────────────────────────────┘
```

### Architecture Patterns Used

- **MVC (Model-View-Controller)**: Backend follows MVC pattern with separate layers for routes, controllers, services, and models
- **Component-Based Architecture**: Frontend uses React Native components for modularity
- **Service-Oriented Design**: Business logic encapsulated in service layer for reusability
- **Middleware Pattern**: Cross-cutting concerns handled through middleware pipeline

---

## Core Features

### 1. Authentication & Access Control

**Employee Authentication**
- Dedicated employee login screen with email/password credentials
- JWT-based authentication with secure token management
- Password reset functionality via OTP verification
- Biometric authentication support (fingerprint/face ID) ready for integration

**Admin Authentication**
- Separate admin login portal with elevated security
- Role-based access control (RBAC)
- Admin-specific operations protected by middleware
- Session management with automatic timeout

### 2. Employee Dashboard

**Personal Overview**
- Attendance summary showing present/absent/late days
- Active and recent leave requests display
- Pending reimbursements and their statuses
- Quick action buttons for common tasks
- Personal notifications badge

**Key Metrics**
- Current month attendance percentage
- Available leave balance across all categories
- Pending reimbursement amounts
- Notification count

### 3. Attendance Management

**Check-in/Check-out System**
- Real-time location-based check-in with GPS tracking
- Automatic time calculation between check-in and check-out
- Location address capture for verification
- Manual check-out option with confirmation
- Daily attendance summary

**Attendance Tracking**
- View detailed attendance history
- Status classification: Present, Absent, Late, Half-day
- Total working hours calculation
- Monthly attendance reports
- Admin can view employee-specific attendance

**Admin Attendance Management**
- Monitor all employees' attendance in real-time
- Mark attendance manually if needed
- Download attendance reports
- Set attendance policies

### 4. Leave Management System

**Leave Categories**
- **Casual Leave (CL)**: Default 6 days per year
- **Sick Leave (SL)**: Default 6 days per year
- **Earned Leave (EL)**: Default 12 days per year

**Employee Leave Operations**
- Submit new leave requests with date range and reason
- View all leave applications with current status
- Check leave balance for each category
- Cancel pending leave requests
- View leave history and past approvals

**Leave Request Workflow**
1. Employee submits leave with start date, end date, type, and reason
2. Request stored with "pending" status
3. Admin reviews and approves/rejects
4. Employee receives notification of decision
5. Approved leaves deducted from balance
6. Leave history maintained for records

**Admin Leave Operations**
- View all leave requests from all employees
- Approve or reject leave requests with comments
- Manually set leave balances annually
- Adjust leave balances for specific employees
- Generate leave utilization reports

### 5. Reimbursement System

**Reimbursement Tracking**
- Submit reimbursement requests with:
  - Expense category
  - Amount
  - Description
  - Supporting documents (receipts, invoices)
  - Expense date

**Reimbursement Workflow**
1. Employee submits expense with documentation
2. Admin reviews and validates
3. Admin approves or rejects
4. Approved reimbursements tracked for payment
5. Payment status updated

**Financial Management**
- Track total reimbursements per employee
- Monthly/quarterly reimbursement summaries
- Categorize expenses for accounting
- Document management and archival

### 6. Daily Reports

**Report Submission**
- Submit daily work reports with:
  - Tasks completed
  - Time spent on activities
  - Challenges/blockers
  - Next day plans
  - Optional attachments

**Report Tracking**
- View submission history
- Track report status (submitted, reviewed, approved)
- Receive admin feedback
- Archive old reports

**Admin Report Management**
- Review employee daily reports
- Provide feedback and comments
- Track employee productivity
- Generate productivity metrics

### 7. Task Management

**Task Assignment (Admin)**
- Create tasks with:
  - Title and description
  - Due dates
  - Assigned employees
  - Priority levels
  - Category/project

**Employee Task Management**
- View assigned tasks
- Track task progress
- Update task status
- Submit completed tasks
- View task history

**Task Workflow**
- New tasks created with status "assigned"
- Employees can update progress
- Completion marking with notes
- Admin reviews and approves

### 8. Notifications System

**Real-time Notifications**
- Leave request approvals/rejections
- Task assignments and updates
- Attendance reminders
- Reimbursement status changes
- System announcements

**Notification Management**
- View notification history
- Mark as read/unread
- Delete notifications
- Notification preferences
- In-app and push notifications

### 9. Analytics & Reporting (Admin)

**Employee Analytics**
- Employee count and distribution
- Departmental breakdown
- Attendance trends
- Leave utilization rates
- Reimbursement statistics

**Reporting Capabilities**
- Generate attendance reports
- Export leave data (CSV/Excel/PDF)
- Create custom reports
- Schedule recurring reports
- Archive historical data

### 10. Settings & User Management

**Profile Management**
- Update personal information
- Change profile picture
- Update contact details
- Modify preferences

**Security Settings**
- Change password
- Security PIN setup
- Biometric authentication settings
- Login history
- Session management

**Admin Settings**
- Company information management
- Holiday calendar configuration
- Leave policy settings
- Notification preferences
- User management

---

## Technology Stack

### Frontend Technologies

**Core Framework**
- **React Native 0.81.5**: Cross-platform mobile app development
- **Expo ~54.0.29**: Development platform and managed service
- **TypeScript ~5.9.2**: Type-safe JavaScript development

**Navigation & UI**
- **React Navigation 7**: Cross-platform navigation framework
  - Native Stack Navigator: Full-screen navigation
  - Bottom Tab Navigator: Tab-based navigation
- **NativeWind 4.2.1**: TailwindCSS for React Native
- **TailwindCSS 3.4.18**: Utility-first CSS framework
- **Lucide React Native 0.555.0**: Beautiful icons library

**State Management & Data**
- **React Hooks**: Built-in state management (useState, useContext, useEffect)
- **AsyncStorage 2.2.0**: Persistent local data storage
- **Axios 1.13.2**: Promise-based HTTP client

**UI Components & Libraries**
- **React Native Calendars 1.1313.0**: Calendar date picker
- **React Native Gifted Charts 1.4.70**: Data visualization
- **React Native Image Picker 8.2.1**: Media selection
- **React Native Vector Icons 10.3.0**: Icon sets
- **React Native Reanimated ~4.1.1**: Smooth animations
- **React Native Safe Area Context ~5.6.0**: Safe area handling

**Device Features**
- **Expo Location 19.0.8**: GPS and location services
- **Expo Image Picker 17.0.10**: Photo/video selection
- **Expo Linear Gradient 15.0.8**: Gradient backgrounds
- **Expo Blur 15.0.8**: Blur effects
- **JWT Decode 4.0.0**: JWT token parsing

### Backend Technologies

**Core Framework & Runtime**
- **Node.js**: JavaScript runtime
- **Express.js 5.2.1**: Web application framework
- **HTTP Server**: Standard Node.js HTTP module

**Database & ORM**
- **MongoDB**: NoSQL document database
- **Mongoose 9.0.0**: MongoDB object modeling

**Real-time Communication**
- **Socket.IO 4.8.1**: Real-time bidirectional communication
- **HTTP Server Integration**: Socket.IO over HTTP

**Authentication & Security**
- **JSON Web Tokens (JWT) 9.0.2**: Stateless authentication
- **bcryptjs 3.0.3**: Password hashing
- **bcrypt 6.0.0**: Additional password hashing
- **Helmet 8.1.0**: HTTP security headers
- **CORS 2.8.5**: Cross-origin resource sharing
- **express-rate-limit 8.2.1**: API rate limiting

**Data Validation & Processing**
- **Joi 18.0.2**: Schema validation
- **express-validator 7.3.1**: Input validation middleware

**File Handling & Storage**
- **Multer 2.0.2**: File upload middleware
- **Cloudinary 1.41.3**: Cloud image storage
- **multer-storage-cloudinary 4.0.0**: Multer + Cloudinary integration

**Data Export & Reporting**
- **ExcelJS 4.4.0**: Excel file generation
- **csv-writer 1.6.0**: CSV file generation
- **PDFKit 0.17.2**: PDF generation

**Push Notifications**
- **expo-server-sdk 4.0.0**: Expo push notification service

**Utilities**
- **Dotenv 17.2.3**: Environment variable management
- **Nodemailer 7.0.11**: Email sending service
- **Winston 3.18.3**: Logging library

### Development Tools

**Frontend**
- **Babel**: JavaScript transpiler with Expo preset
- **ESLint/Prettier**: Code formatting and linting (Prettier plugin for Tailwind)

**Backend**
- **npm**: Package manager
- **Git**: Version control

---

## Installation & Setup

### Prerequisites

**System Requirements**
- **Node.js**: Version 18 or higher
- **npm or yarn**: Package manager
- **MongoDB**: Local instance or cloud (MongoDB Atlas)
- **Git**: Version control system
- **Android Studio** or **Xcode**: For mobile development

**Optional but Recommended**
- **Expo CLI**: `npm install -g @expo/cli`
- **VSCode**: Code editor with extensions (ES7+ React/Redux/React-Native snippets)

### Frontend Setup

**Step 1: Clone Repository**
```bash
git clone https://github.com/ritikdevelop/HRMS.git
cd HRMS
```

**Step 2: Install Dependencies**
```bash
npm install
```

**Step 3: Configure Environment Variables**
Create a `.env` file in the root directory:
```
EXPO_PUBLIC_API_BASE_URL=http://your-backend-url:3000
EXPO_PUBLIC_APP_NAME=HRMS
```

**Step 4: Start Development Server**
```bash
# Start the development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run on Web
npm run web
```

**Step 5: Development Workflow**
- The app hot-reloads when you save changes
- Use Expo Go app on your device to preview
- Press 'r' to reload, 'i' for iOS, 'a' for Android in the terminal

### Backend Setup

**Step 1: Navigate to Backend Directory**
```bash
cd Backend
```

**Step 2: Install Dependencies**
```bash
npm install
```

**Step 3: Create Environment File**
Create a `.env` file with the following variables:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/hrms
# Or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/hrms

JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_EXPIRE=7d

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

EXPO_PUSH_TOKEN=your_expo_token_if_using_push_notifications

NODE_ENV=development
```

**Step 4: Start Backend Server**
```bash
# With development monitoring (if nodemon installed)
npm start

# Backend will run on http://localhost:3000
```

**Step 5: Database Connection**
- Ensure MongoDB service is running
- For local MongoDB:
  ```bash
  # Windows
  mongod
  
  # Mac
  brew services start mongodb-community
  
  # Linux
  sudo systemctl start mongod
  ```

### Database Initialization

**Create Initial Collections**
```bash
# MongoDB automatically creates collections when first document is inserted
# However, you can manually create indexes for better performance
```

**Seed Initial Data (Optional)**
You may create seed scripts to populate initial data:
- Admin users
- Department information
- Holiday calendar
- Leave policies

---

## Frontend Architecture

### Component Structure

**Screen Components**
- **SplashScreen**: Application loading state
- **GetStartedScreen**: Initial onboarding
- **AdminLoginScreen/EmployeeLoginScreen**: Authentication
- **DashboardScreens**: Main interface for users

**Feature Components**
- **AddLeave**: Leave request submission form
- **LeaveBalance**: Leave balance display
- **AttendanceCheckIn**: Check-in functionality
- **AddTask**: Task creation form
- **ProfileInformation**: Profile management

**Utility Components**
- **SuccessModal**: Success feedback display
- **SetLeaveBalancesModal**: Admin leave configuration

### Navigation Structure

**Root Navigation Stack**
- Splash Screen (Initial)
- Get Started Screen
- Login Screens (Admin/Employee)
- Bottom Tab Navigators (based on user role)
- Detail/Modal Screens (push navigation)

**Employee Navigation Stack**
- Dashboard
- Leave Management
- Attendance
- Reimbursement
- Daily Reports
- Tasks
- Notifications
- Settings

**Admin Navigation Stack**
- Dashboard
- Employee Management
- Analytics
- Leave Approvals
- Attendance Monitoring
- Reimbursement Reviews
- Notifications
- User Management
- Settings

### State Management

**Local Component State**
```typescript
// Using React Hooks
const [isLoading, setIsLoading] = useState(false);
const [data, setData] = useState(null);
const [error, setError] = useState(null);
```

**Persistent Storage**
```typescript
// AsyncStorage for user session
await AsyncStorage.setItem('userToken', token);
const token = await AsyncStorage.getItem('userToken');
```

**Context API Usage**
- User authentication context
- Theme context
- Notification context

### API Integration

**Axios Configuration**
```typescript
// Base API instance with default headers
const api = axios.create({
  baseURL: 'https://employ-trac.onrender.com',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to all requests
api.interceptors.request.use((config) => {
  const token = AsyncStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

**API Service Methods**
- Login/Authentication
- Fetch user data
- CRUD operations for leaves, attendance, etc.
- File uploads
- Notifications

### Styling System

**TailwindCSS with NativeWind**
```typescript
<View className="bg-white rounded-lg shadow p-4">
  <Text className="text-lg font-bold text-gray-800">Header</Text>
  <Text className="text-sm text-gray-500 mt-2">Description</Text>
</View>
```

**Color System**
- Primary: Brand color
- Secondary: Accent color
- Success: Green for approved
- Warning: Yellow for pending
- Error: Red for rejected
- Neutral: Gray for inactive

**Responsive Design**
- Adapts to different screen sizes
- Safe area handling for notches
- Flexible layouts with NativeWind

---

## Backend Architecture

### Route Layer

All routes follow RESTful conventions with JWT authentication:

**Admin Routes** (`/admin`)
- `POST /admin/register` - Admin registration
- `POST /admin/login` - Admin authentication
- `GET /admin/profile` - Get admin profile
- `PUT /admin/profile` - Update admin profile
- `POST /admin/employees` - Add new employee
- `GET /admin/employees` - List all employees
- `GET /admin/analytics` - Get analytics data

**Employee Routes** (`/employee`)
- `POST /employee/login` - Employee login
- `POST /employee/register` - Employee registration
- `GET /employee/profile` - Get profile
- `PUT /employee/profile` - Update profile
- `GET /employee/dashboard` - Dashboard data
- `POST /employee/password/change` - Change password

**Leave Routes** (`/leave`)
- `POST /leave/submit` - Submit leave request
- `GET /leave` - Get all leaves for user
- `GET /leave/balance` - Check leave balance
- `GET /leave/:id` - Get specific leave
- `PUT /leave/:id/approve` - Approve leave (admin)
- `PUT /leave/:id/reject` - Reject leave (admin)

**Attendance Routes** (`/attendance`)
- `POST /attendance/check-in` - Employee check-in
- `POST /attendance/check-out` - Employee check-out
- `GET /attendance` - Get attendance records
- `GET /attendance/:date` - Get attendance by date

**Reimbursement Routes** (`/reimburse`)
- `POST /reimburse/submit` - Submit reimbursement
- `GET /reimburse` - Get all reimbursements
- `GET /reimburse/:id` - Get specific reimbursement
- `PUT /reimburse/:id/approve` - Approve (admin)
- `PUT /reimburse/:id/reject` - Reject (admin)

**Daily Report Routes** (`/daily-report`)
- `POST /daily-report/submit` - Submit daily report
- `GET /daily-report` - Get reports
- `GET /daily-report/:id` - Get specific report

**Notification Routes** (`/notifications`)
- `GET /notifications` - Get user notifications
- `PUT /notifications/:id/read` - Mark as read
- `DELETE /notifications/:id` - Delete notification

**Task Routes** (`/tasks`)
- `POST /tasks` - Create task (admin)
- `GET /tasks` - Get tasks
- `PUT /tasks/:id` - Update task
- `DELETE /tasks/:id` - Delete task

### Controller Layer

Controllers handle request processing and orchestrate service calls:

**Key Responsibilities**
- Extract request data
- Validate input parameters
- Call appropriate service methods
- Handle errors and edge cases
- Format and send responses

**Response Format**
```javascript
// Success Response
{
  success: true,
  data: { /* payload */ },
  message: "Operation successful"
}

// Error Response
{
  success: false,
  message: "Error description",
  error: { /* error details */ }
}
```

### Service Layer

Services contain core business logic:

**Leave Service**
- Calculate leave balance
- Validate leave dates
- Process leave approvals
- Update leave status
- Generate leave reports

**Attendance Service**
- Calculate working hours
- Determine attendance status
- Generate attendance summaries
- Export attendance data

**Reimbursement Service**
- Process reimbursement requests
- Calculate totals
- Generate expense reports
- Track payment status

**Employee Service**
- Create/update employee records
- Manage employee documents
- Calculate analytics
- Handle employee deactivation

**Notification Service**
- Create notification records
- Send Socket.IO events
- Format notification messages
- Manage notification history

### Middleware Layer

**Authentication Middleware**
```javascript
// Verify JWT token
const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.sendStatus(401);
  
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};
```

**Authorization Middleware**
```javascript
// Check user role
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }
  next();
};
```

**File Upload Middleware**
```javascript
// Multer configuration for file uploads
const upload = multer({
  storage: cloudinaryStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    // Validate file types
  }
});
```

**Error Handling**
```javascript
// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Server error'
  });
});
```

### Model Layer

**Data Models with Mongoose**

Each model follows a consistent structure:

**Employee Model**
- Unique email
- Hashed password
- Personal information
- Leave balances (CL, SL, EL)
- Department/position
- Profile picture

**Leave Model**
- Reference to employee
- Start and end dates
- Leave type
- Reason
- Status (pending/approved/rejected)
- Timestamps

**Attendance Model**
- Reference to employee
- Date
- Check-in/check-out times
- Location data (GPS)
- Total hours worked
- Status

**Reimbursement Model**
- Reference to employee
- Amount
- Category
- Description
- Receipts/documents
- Status
- Approval notes

**Daily Report Model**
- Reference to employee
- Report date
- Tasks completed
- Hours spent
- Challenges
- Next day plans
- Attachments

**Task Model**
- Title and description
- Assigned employee(s)
- Due date
- Priority
- Status
- Comments

**Notification Model**
- User reference
- Message content
- Type (leave, task, etc.)
- Status (read/unread)
- Action URL
- Timestamps

### Database Relationships

```
Employee (1) ──> (Many) Leave
Employee (1) ──> (Many) Attendance
Employee (1) ──> (Many) Reimbursement
Employee (1) ──> (Many) DailyReport
Employee (1) ──> (Many) Task
Employee (1) ──> (Many) Notification
Admin (1) ──> (Many) Employee
```

---

## API Endpoints

### Authentication Endpoints

```
POST   /admin/login
POST   /admin/register
POST   /employee/login
POST   /employee/register
POST   /employee/forgot-password
POST   /employee/verify-otp
POST   /employee/reset-password
```

### Employee Management Endpoints

```
GET    /employee/profile
PUT    /employee/profile
PUT    /employee/password/change
GET    /admin/employees
POST   /admin/employees
GET    /admin/employees/:id
PUT    /admin/employees/:id
DELETE /admin/employees/:id
GET    /admin/employees/analytics
```

### Leave Endpoints

```
POST   /leave/submit
GET    /leave
GET    /leave/balance
GET    /leave/:id
PUT    /leave/:id
DELETE /leave/:id
PUT    /leave/:id/approve
PUT    /leave/:id/reject
PUT    /leave/appoint/:employeeId
GET    /leave/recent/:employeeId
```

### Attendance Endpoints

```
POST   /attendance/check-in
POST   /attendance/check-out
GET    /attendance
GET    /attendance/record/:date
GET    /attendance/employee/:employeeId
```

### Reimbursement Endpoints

```
POST   /reimburse/submit
GET    /reimburse
GET    /reimburse/:id
PUT    /reimburse/:id
DELETE /reimburse/:id
PUT    /reimburse/:id/approve
PUT    /reimburse/:id/reject
```

### Daily Report Endpoints

```
POST   /daily-report/submit
GET    /daily-report
GET    /daily-report/:id
PUT    /daily-report/:id
DELETE /daily-report/:id
```

### Task Endpoints

```
POST   /tasks
GET    /tasks
GET    /tasks/:id
PUT    /tasks/:id
DELETE /tasks/:id
GET    /tasks/employee/:employeeId
```

### Notification Endpoints

```
GET    /notifications
GET    /notifications/:id
PUT    /notifications/:id/read
DELETE /notifications/:id
```

---

## Database Schema

### Employee Collection

```javascript
{
  _id: ObjectId,
  email: String (unique),
  password: String (hashed),
  name: String,
  role: String (enum: ['employee', 'admin']),
  company: String,
  phone: String,
  position: String,
  department: String,
  address: String,
  dateOfJoining: Date,
  profilePicture: String (URL),
  
  // Leave Balances
  totalCasualLeave: Number (default: 6),
  totalSickLeave: Number (default: 6),
  totalEarnedLeave: Number (default: 12),
  casualLeaveUsed: Number (default: 0),
  sickLeaveUsed: Number (default: 0),
  earnedLeaveUsed: Number (default: 0),
  
  // Metadata
  isActive: Boolean (default: true),
  lastLogin: Date,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### Leave Collection

```javascript
{
  _id: ObjectId,
  employee: ObjectId (ref: Employee),
  startDate: Date,
  endDate: Date,
  leaveType: String (enum: ['CL-CasualLeave', 'SL-SickLeave', 'EL-EarnedLeave']),
  reason: String,
  status: String (enum: ['pending', 'approved', 'rejected'], default: 'pending'),
  approvalNotes: String,
  approvedBy: ObjectId (ref: Admin),
  numberOfDays: Number,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### Attendance Collection

```javascript
{
  _id: ObjectId,
  employee: ObjectId (ref: Employee),
  date: Date,
  checkInTime: String (HH:MM format),
  checkOutTime: String (HH:MM format),
  location: {
    latitude: Number,
    longitude: Number,
    address: String
  },
  totalHours: Number,
  status: String (enum: ['present', 'absent', 'late', 'half-day'], default: 'present'),
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### Reimbursement Collection

```javascript
{
  _id: ObjectId,
  employee: ObjectId (ref: Employee),
  amount: Number,
  category: String,
  description: String,
  expenseDate: Date,
  receipts: [String] (URLs),
  status: String (enum: ['pending', 'approved', 'rejected', 'paid'], default: 'pending'),
  approvalNotes: String,
  approvedBy: ObjectId (ref: Admin),
  paymentDate: Date,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### Daily Report Collection

```javascript
{
  _id: ObjectId,
  employee: ObjectId (ref: Employee),
  reportDate: Date,
  tasksCompleted: String,
  hoursSpent: Number,
  challenges: String,
  nextDayPlans: String,
  attachments: [String] (URLs),
  status: String (enum: ['draft', 'submitted', 'reviewed', 'approved']),
  adminFeedback: String,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### Task Collection

```javascript
{
  _id: ObjectId,
  title: String,
  description: String,
  assignedTo: ObjectId (ref: Employee),
  createdBy: ObjectId (ref: Admin),
  dueDate: Date,
  priority: String (enum: ['low', 'medium', 'high']),
  category: String,
  status: String (enum: ['assigned', 'in-progress', 'completed', 'cancelled']),
  completionNotes: String,
  completionDate: Date,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### Notification Collection

```javascript
{
  _id: ObjectId,
  user: ObjectId (ref: Employee),
  title: String,
  message: String,
  type: String (enum: ['leave', 'task', 'attendance', 'reimbursement', 'system']),
  relatedEntity: ObjectId,
  actionUrl: String,
  isRead: Boolean (default: false),
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

---

## Authentication & Security

### JWT Implementation

**Token Generation**
```javascript
const token = jwt.sign(
  { 
    id: user._id, 
    email: user.email, 
    role: user.role 
  },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);
```

**Token Validation**
- Tokens included in Authorization header: `Bearer {token}`
- Tokens automatically validated by middleware
- Expired tokens return 401 Unauthorized
- Invalid tokens return 403 Forbidden

### Password Security

**Hashing Algorithm**
- bcryptjs with salt rounds (10-12)
- Passwords never stored in plain text
- Each password hash is unique (due to salt)

**Password Reset Flow**
1. User requests password reset
2. OTP sent to registered email
3. User verifies OTP
4. User creates new password
5. Password hashed and stored
6. User redirected to login

### Role-Based Access Control

**Roles**
- **Employee**: Can manage own data and requests
- **Admin**: Full system access

**Authorization Checks**
```javascript
// Middleware for admin-only operations
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Unauthorized' });
  }
  next();
};

// Middleware for user's own data
const adminOrSelf = (req, res, next) => {
  if (req.user.role === 'admin' || req.user.id === req.params.userId) {
    next();
  } else {
    res.status(403).json({ message: 'Forbidden' });
  }
};
```

### Security Measures Implemented

**CORS Configuration**
- Restricted to specific origins
- Prevents unauthorized cross-origin requests

**Rate Limiting**
- Prevents brute force attacks
- Login endpoint: 5 attempts per 15 minutes
- API endpoints: 100 requests per hour

**Input Validation**
- All inputs validated using Joi/express-validator
- Prevents SQL injection and XSS attacks
- Type checking for numeric fields

**HTTPS/TLS**
- All production communications encrypted
- SSL certificates required
- Prevents man-in-the-middle attacks

**Helmet Security Headers**
- Sets various HTTP headers for protection
- Content Security Policy
- X-Frame-Options (prevents clickjacking)
- X-Content-Type-Options

**Data Encryption**
- Sensitive data encrypted at rest
- Files uploaded to Cloudinary (secure CDN)
- Database connection credentials in environment variables

---

## Real-time Features

### Socket.IO Implementation

**Server Configuration**
```javascript
const { Server } = require('socket.io');
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});
```

**Client Connection (Frontend)**
```typescript
import io from 'socket.io-client';

const socket = io('http://backend-url:3000', {
  auth: { token: userToken }
});
```

### Real-time Events

**Leave Approval Notification**
```javascript
// Backend
socket.emit('leave:approved', {
  leaveId: leave._id,
  employee: leave.employee,
  message: 'Your leave has been approved'
});

// Frontend
socket.on('leave:approved', (data) => {
  // Update UI, show notification
  addNotification(data.message);
});
```

**Task Assignment Notification**
```javascript
// Backend
socket.emit('task:assigned', {
  taskId: task._id,
  assignedTo: task.assignedTo,
  title: task.title
});
```

**Attendance Check-in Confirmation**
```javascript
// Real-time confirmation of successful check-in
socket.emit('attendance:checked-in', {
  timestamp: Date.now(),
  location: checkinLocation
});
```

**Live Notifications Dashboard**
- Admin receives real-time updates on user activities
- Employee receives instant notifications
- Notification bell updates automatically

### Notification Types

1. **System Notifications**: Announcements, maintenance alerts
2. **Leave Notifications**: Application status changes
3. **Task Notifications**: Assignments, completions, reminders
4. **Attendance Notifications**: Check-in confirmations, alerts
5. **Reimbursement Notifications**: Status updates, payment confirmations

---

## User Roles & Permissions

### Employee Role

**Permissions**
- ✓ View own profile and personal information
- ✓ Submit leave requests
- ✓ View own leave balance and history
- ✓ Check-in and check-out
- ✓ View own attendance records
- ✓ Submit reimbursement requests
- ✓ View reimbursement status
- ✓ Submit daily reports
- ✓ View assigned tasks and update progress
- ✓ Change own password
- ✓ Receive and view notifications
- ✗ Cannot approve leaves
- ✗ Cannot view other employees' data
- ✗ Cannot access admin features

**Employee Actions**
- Manage personal dashboard
- Request leave with approval workflow
- Track attendance
- Submit expenses
- Log daily activities
- Receive task assignments

### Admin Role

**Permissions**
- ✓ Full access to all employee data
- ✓ Create and manage employee accounts
- ✓ View analytics and reports
- ✓ Approve/reject leave requests
- ✓ Set leave balances
- ✓ Monitor attendance
- ✓ Approve reimbursements
- ✓ View all daily reports
- ✓ Create and assign tasks
- ✓ Send system-wide notifications
- ✓ Access audit logs
- ✓ Manage company settings

**Admin Actions**
- Administer user accounts
- Review and approve/reject requests
- Generate reports and analytics
- Configure system settings
- Manage organizational data

---

## Key Workflows

### Leave Request Workflow

```
Employee             System              Admin              Notification
    │                  │                  │                    │
    │────Submit Leave──>│                  │                    │
    │                  │─Save in DB─>     │                    │
    │                  │ (pending)        │                    │
    │                  │─────Request───────>                   │
    │                  │              Review                   │
    │                  │<─Approve/Reject─│                    │
    │<─Update Status───│                  │                    │
    │                  │─Deduct Balance──>│                    │
    │                  │             Update                   │
    │                  │────────────Notification──────────────>│
    │                  │                  │          Display to Employee
```

**Steps**
1. Employee navigates to Leave section
2. Fills in leave details (date range, type, reason)
3. Submits request
4. System validates dates and balance
5. Creates leave record with "pending" status
6. Admin receives notification
7. Admin reviews and approves/rejects
8. Employee notified
9. If approved, balance updated automatically
10. Leave visible in history

### Attendance Check-in/Check-out Workflow

```
Employee                System              Database            GPS Service
    │                    │                    │                    │
    │─Check-in Button──> │                    │                    │
    │                   Get Location────────────────────────────────>
    │                    │                    │            Return Coordinates
    │                    │<─────Location Data─────────────────────
    │                    │─Save Location──────>                    │
    │                    │─Save Time──────────>                    │
    │<─Confirmation──────│                    │                    │
    │   (Message)        │                    │                    │
    │                    │                    │                    │
    │  [Working Hours]   │                    │                    │
    │                    │                    │                    │
    │─Check-out Button──>│                    │                    │
    │                   Get Location────────────────────────────────>
    │                    │<─────Location Data─────────────────────
    │                    │─Calculate Hours────>                    │
    │                    │─Update Record──────>                    │
    │<─Confirmation──────│                    │                    │
    │   (Summary)        │                    │                    │
```

**Steps**
1. Employee taps Check-in button
2. App fetches current GPS location
3. System captures timestamp and location
4. Database record created with check-in details
5. Employee sees confirmation
6. During work day, employee can view current session
7. At end of day, taps Check-out
8. GPS location captured again
9. System calculates working hours
10. Final attendance record saved
11. Status determined based on hours (present/late/half-day)
12. Record visible in attendance history

### Reimbursement Request Workflow

```
Employee               System              Admin               Finance
    │                   │                   │                    │
    │─Submit Request──→  │                   │                    │
    │  (w/receipts)     │─Save Data────────>│                    │
    │                   │─Notify──────────>│                    │
    │                   │               Review                   │
    │                   │<─Approve/Reject│                     │
    │<─Status Update────│                 │                    │
    │                   │─Mark for────────────────────────────>│
    │                   │  Payment        │                   Process
    │                   │                 │                  Payment
    │                   │<─Payment Done─────────────────────
    │<─Paid Status──────│                 │                    │
```

**Steps**
1. Employee navigates to Reimbursement
2. Enters expense details and uploads receipts
3. Submits request
4. System validates and saves
5. Admin notification sent
6. Admin reviews documentation
7. Admin approves or rejects
8. Employee notified of decision
9. If approved, marked for payment processing
10. Finance processes payment
11. Employee notified of completion
12. Status updated to "Paid"

---

## Development Guidelines

### Code Standards

**TypeScript Frontend**
- Use strict type checking
- Avoid `any` type
- Define interfaces for data models
- Use absolute imports for clarity

**JavaScript Backend**
- Follow ES6+ syntax
- Use async/await over callbacks
- Use middleware for cross-cutting concerns
- Handle errors explicitly
- Document complex functions

### Naming Conventions

**Files**
- Screens: PascalCase with "Screen" suffix (e.g., `EmployeeDashboardScreen.tsx`)
- Components: PascalCase (e.g., `LeaveBalance.tsx`)
- Services: camelCase with "service" suffix (e.g., `leave.service.js`)
- Models: camelCase with "model" suffix (e.g., `employee.model.js`)
- Routes: camelCase with "route" suffix (e.g., `leave.route.js`)

**Variables & Functions**
- camelCase for variables: `const userData = { ... }`
- camelCase for functions: `const getUserData = () => { ... }`
- UPPER_CASE for constants: `const MAX_RETRIES = 3`

### Git Workflow

**Branch Naming**
- Feature: `feature/feature-name`
- Bug fix: `fix/bug-description`
- Hotfix: `hotfix/critical-issue`

**Commit Messages**
```
feat: Add new feature description
fix: Fix bug description
docs: Update documentation
style: Format code
refactor: Reorganize code
test: Add/update tests
chore: Update dependencies
```

### Testing Recommendations

**Unit Tests**
- Test individual service functions
- Test input validation
- Test error handling

**Integration Tests**
- Test API endpoints
- Test database operations
- Test authentication flow

**E2E Tests**
- Test complete user workflows
- Test navigation flow
- Test critical features

### Performance Optimization

**Frontend**
- Implement lazy loading for screens
- Use React.memo for expensive components
- Minimize re-renders with proper state management
- Cache API responses with appropriate TTL
- Optimize images and assets

**Backend**
- Use database indexes for frequently queried fields
- Implement pagination for large datasets
- Cache frequently accessed data (Redis-ready)
- Optimize queries with aggregation pipelines
- Use connection pooling for database

### Deployment Considerations

**Frontend Deployment**
- Use Expo EAS for production builds
- Implement App Store and Play Store distribution
- Use code signing for security
- Set up automatic updates via Expo Updates

**Backend Deployment**
- Use environment variables for configuration
- Set up production database
- Enable HTTPS/SSL
- Implement proper logging and monitoring
- Set up automated backups
- Use process manager (PM2, Docker)
- Configure reverse proxy (Nginx)

---

## Conclusion

The HRMS application is a comprehensive, production-ready solution for managing human resources in organizations. With its well-architected frontend and backend, it provides a seamless experience for both employees and administrators. The modular design allows for easy maintenance and feature additions.

### Key Strengths

- **User-Friendly Interface**: Intuitive UI using React Native and NativeWind
- **Scalable Architecture**: Service-oriented design for easy expansion
- **Real-time Communication**: Socket.IO for instant notifications
- **Security First**: JWT authentication, input validation, rate limiting
- **Data-Driven**: Analytics and reporting capabilities
- **Cross-Platform**: Works on iOS, Android, and Web

### Future Enhancement Opportunities

- Advanced analytics with machine learning
- Multi-language support
- Offline-first architecture with data syncing
- Mobile biometric authentication
- Advanced workflow customization
- Integration with third-party HR systems
- Advanced reporting with custom queries
- Performance management module
- Employee self-service portals

---

**Document Version**: 1.0  
**Last Updated**: February 4, 2026  
**Maintained By**: HRMS Development Team
