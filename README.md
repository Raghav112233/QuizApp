# University Quiz Platform

A full-featured quiz platform for university coursework, supporting both students and administrators.

## Features

### For Students
- Register and login
- Take timed quizzes
- View quiz history and detailed reports
- Track performance over time
- Autosave answers every 10 seconds

### For Administrators
- Create and manage quizzes
- Schedule quiz availability
- View analytics and statistics
- Export results as CSV
- Manage quiz questions (MCQ, short answer, numeric)

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB (local or Atlas)
- **Authentication**: JWT (Access + Refresh tokens)
- **Frontend**: Vanilla JavaScript, HTML5, CSS3

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas account)
- npm or yarn

## Installation

### Step 1: Clone and Install Dependencies

```bash
# Navigate to project directory
cd QuizApp

# Install dependencies
npm install
```

### Step 2: Environment Setup

**MANUAL CHECKPOINT #1: Environment Variables**

1. Create a `.env` file in the root directory:

```bash
# On Windows (PowerShell)
copy .env.example .env

# On Linux/macOS
cp .env.example .env
```

2. Open `.env` file and fill in the following:

```
PORT=4000
MONGO_URI=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=7d
COOKIE_DOMAIN=localhost
COOKIE_SECURE=false
```

### Step 3: Generate JWT Secrets

**MANUAL CHECKPOINT #2: Generate Secure Secrets**

Run the following command to generate secure random secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run this command **twice** and copy each output:
- First output → paste into `JWT_ACCESS_SECRET` in `.env`
- Second output → paste into `JWT_REFRESH_SECRET` in `.env`

**Example:**
```bash
# First run
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Output: a1b2c3d4e5f6... (copy this to JWT_ACCESS_SECRET)

# Second run
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Output: f6e5d4c3b2a1... (copy this to JWT_REFRESH_SECRET)
```

### Step 4: Database Setup

**MANUAL CHECKPOINT #3: MongoDB Connection**

Choose one of the following options:

#### Option A: Local MongoDB

1. **Install MongoDB:**
   - **Windows**: Download from https://www.mongodb.com/try/download/community
   - **macOS**: `brew install mongodb-community`
   - **Linux**: Follow guide at https://docs.mongodb.com/manual/installation/

2. **Start MongoDB service:**
   - **Windows**: MongoDB should start automatically as a service
   - **macOS/Linux**: `sudo systemctl start mongod` or `mongod`

3. **Set MONGO_URI in .env:**
   ```
   MONGO_URI=mongodb://localhost:27017/quizapp
   ```

4. **Test the connection:**
   ```bash
   npm run test-db
   ```
   
   This will verify your MongoDB connection is working correctly.

#### Option B: MongoDB Atlas (Cloud)

1. **Create account**: Go to https://www.mongodb.com/cloud/atlas

2. **Create cluster**: 
   - Click "Build a Database"
   - Choose free tier (M0)
   - Select cloud provider and region
   - Click "Create"

3. **Create database user**:
   - Go to "Database Access"
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Enter username and password (save these!)
   - Set privileges: "Atlas admin" (or read/write)
   - Click "Add User"

4. **Whitelist IP address**:
   - Go to "Network Access"
   - Click "Add IP Address"
   - For development: Click "Allow Access from Anywhere" (0.0.0.0/0)
   - Click "Confirm"

5. **Get connection string**:
   - Go to "Database" → "Connect"
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your database user password
   - Replace `<dbname>` with `quizapp`

6. **Set MONGO_URI in .env:**
   ```
   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/quizapp
   ```

7. **Test the connection:**
   ```bash
   npm run test-db
   ```
   
   This will verify your MongoDB connection is working correctly.

### Step 5: Create Admin User

**MANUAL CHECKPOINT #4: Create First Admin**

Run the admin creation script:

```bash
npm run create-admin
```

The script will prompt you for:
- Full Name
- Email
- Password (will be hidden)
- Confirm Password

**Example:**
```
Full Name: Admin User
Email: admin@university.edu
Password: ********
Confirm Password: ********
```

Save these credentials securely!

### Step 6: Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:4000`

**VERIFICATION:**
- Open http://localhost:4000 in your browser
- You should see the landing page
- Check console for any errors

## Usage

### Frontend Access

- **Landing Page**: http://localhost:4000
- **Student Registration**: http://localhost:4000/register.html
- **Login**: http://localhost:4000/login.html
- **Student Dashboard**: http://localhost:4000/student-dashboard.html (after login)
- **Admin Dashboard**: http://localhost:4000/admin-dashboard.html (after admin login)

### API Endpoints

See `tests/manual.md` for detailed API documentation and curl examples.

Base URL: `http://localhost:4000`

#### Authentication
- `POST /api/v1/auth/register` - Register student
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout

#### Quizzes
- `GET /api/v1/quizzes` - List quizzes
- `GET /api/v1/quizzes/:id` - Get quiz details
- `POST /api/v1/quizzes` - Create quiz (admin)
- `PUT /api/v1/quizzes/:id` - Update quiz (admin)
- `DELETE /api/v1/quizzes/:id` - Delete quiz (admin)
- `POST /api/v1/quizzes/:id/publish` - Publish/unpublish (admin)

#### Attempts
- `POST /api/v1/quizzes/:id/start` - Start quiz attempt
- `POST /api/v1/attempts/:attemptId/answer` - Save answer (autosave)
- `POST /api/v1/attempts/:attemptId/submit` - Submit attempt
- `GET /api/v1/attempts/:attemptId` - Get attempt details
- `GET /api/v1/attempts/users/:userId/attempts` - Get user's attempts

#### Admin
- `GET /api/v1/admin/quizzes/:id/stats` - Get quiz statistics
- `GET /api/v1/admin/exports/quizzes/:id/csv` - Export quiz CSV
- `GET /api/v1/admin/students/:userId/reports` - Get student reports

## Project Structure

```
QuizApp/
├── src/
│   ├── index.js              # Main server entry point
│   ├── db/
│   │   └── connect.js       # MongoDB connection
│   ├── models/               # Mongoose models
│   │   ├── User.js
│   │   ├── Quiz.js
│   │   ├── Question.js
│   │   ├── Attempt.js
│   │   └── AuditLog.js
│   ├── controllers/          # Route controllers
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── quizController.js
│   │   ├── attemptController.js
│   │   └── adminController.js
│   ├── routes/               # Express routes
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── quizzes.js
│   │   ├── attempts.js
│   │   └── admin.js
│   ├── middleware/
│   │   └── auth.js           # JWT authentication middleware
│   ├── utils/
│   │   ├── jwt.js            # JWT token utilities
│   │   ├── grading.js        # Auto-grading logic
│   │   └── auditLogger.js    # Audit logging
│   └── public/               # Static frontend files
│       ├── index.html
│       ├── login.html
│       ├── register.html
│       ├── student-dashboard.html
│       ├── quiz-player.html
│       ├── quiz-results.html
│       ├── admin-dashboard.html
│       ├── admin-quiz-details.html
│       ├── config.js
│       └── styles.css
├── scripts/
│   └── create-admin.js       # Admin user creation script
├── tests/
│   └── manual.md            # Manual test instructions
├── .env.example             # Environment variables template
├── .gitignore
├── package.json
├── README.md
└── CHANGES.md               # Change log
```

## Troubleshooting

### Server won't start
- Check if PORT 4000 is available
- Verify all environment variables are set in `.env`
- Check MongoDB connection (see Step 4)

### Database connection fails
- Verify MongoDB is running (local) or Atlas cluster is active
- Check MONGO_URI format in `.env`
- Verify IP whitelist (for Atlas)
- Check database user credentials

### Authentication fails
- Verify JWT secrets are set correctly
- Check token expiration times
- Clear browser cookies and try again

### Frontend can't connect to API
- Update `API_BASE_URL` in `src/public/config.js`
- Check CORS settings in `src/index.js`
- Verify server is running

## Security Notes

- **Never commit `.env` file** (already in `.gitignore`)
- **Keep JWT secrets secure** - rotate them periodically
- **Use HTTPS in production** - set `COOKIE_SECURE=true`
- **Limit database access** - use least privilege principle
- **Store passwords securely** - always hashed with bcrypt

## Development

### Running in Development Mode

```bash
npm run dev
```

This uses `nodemon` to automatically restart the server on file changes.

### Manual Testing

See `tests/manual.md` for detailed curl commands to test all endpoints.

## Production Deployment

### Preparation

1. Set `NODE_ENV=production` in `.env`
2. Set `COOKIE_SECURE=true` (requires HTTPS)
3. Update `COOKIE_DOMAIN` to your domain
4. Use strong, unique JWT secrets
5. Enable MongoDB authentication
6. Set up HTTPS/TLS certificates

### Deployment Options

- **Heroku**: Add MongoDB Atlas addon, set config vars
- **DigitalOcean**: Deploy Node.js app, connect to MongoDB
- **AWS**: Use EC2 + RDS or MongoDB Atlas
- **Vercel/Netlify**: For frontend only (requires separate API server)

## Support

For issues and questions:
1. Check `CHANGES.md` for recent updates
2. Review `tests/manual.md` for API examples
3. Check server console logs for errors

## License

ISC

---

**⚠️ IMPORTANT**: This application requires manual setup at several checkpoints. Follow the README carefully and ensure all manual steps are completed before using the application.

