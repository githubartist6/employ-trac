# HRMS Backend

A Node.js backend application for Human Resource Management System (HRMS) built with Express.js, MongoDB, and Socket.IO for real-time communication.

## Features

- **User Management**: Admin and employee authentication and management
- **Leave Management**: Apply, approve, and track leave requests
- **Attendance Tracking**: Record and monitor employee attendance
- **Reimbursement System**: Submit and process reimbursement requests
- **Daily Reports**: Submit and manage daily work reports
- **Notifications**: Real-time notifications using Socket.IO
- **Security**: JWT authentication, rate limiting, and input validation

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Real-time Communication**: Socket.IO
- **Authentication**: JSON Web Tokens (JWT)
- **Validation**: Joi
- **Security**: Helmet, CORS, bcrypt for password hashing
- **Email**: Nodemailer
- **Logging**: Winston
- **Rate Limiting**: express-rate-limit

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd Backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory and add the following environment variables:
   ```
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/hrms
   JWT_SECRET=your_jwt_secret_key
   EMAIL_USER=your_email@example.com
   EMAIL_PASS=your_email_password
   ```

4. Start the server:
   ```bash
   node index.js
   ```

## Usage

The server will start on the specified port (default: 3000). You can access the API endpoints at `http://localhost:3000`.

### API Endpoints

#### Admin Routes (`/admin`)
- Routes defined in `./routes/admin.route`

#### Employee Routes (`/employee`)
- Routes defined in `./routes/employee.route`

#### Leave Routes (`/leave`)
- Routes defined in `./routes/leave.route`

#### Reimbursement Routes (`/reimburse`)
- Routes defined in `./routes/reimburse.route`

#### Daily Report Routes (`/daily-report`)
- Routes defined in `./routes/daily.report.route`

#### Attendance Routes (`/attendance`)
- Routes defined in `./routes/attendance.route`

#### Notification Routes (`/notifications`)
- Routes defined in `./routes/notification.route`

## Project Structure

```
Backend/
├── config/
│   └── db.js              # Database connection
├── controllers/           # Route controllers
├── middleware/
│   └── auth.middleware.js # Authentication middleware
├── models/                # Mongoose models
├── routes/                # API routes
├── services/              # Business logic services
├── index.js               # Main application file
├── package.json
└── Readme.md
```

## Environment Variables

- `PORT`: Server port (default: 3000)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT token generation
- `EMAIL_USER`: Email address for sending notifications
- `EMAIL_PASS`: Email password or app password

## Socket.IO Events

The application uses Socket.IO for real-time communication:

- `connection`: Fired when a client connects
- `disconnect`: Fired when a client disconnects

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License.
