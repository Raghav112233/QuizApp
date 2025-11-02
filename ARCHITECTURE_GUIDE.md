# QuizApp Architecture Guide

> **Complete Overview & Entry Guide for Developers**

This document provides a comprehensive overview of the QuizApp codebase architecture, explaining how the system works, where data is stored, authentication mechanisms, and how all components interact.

---

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [System Architecture](#system-architecture)
4. [Database & Data Storage](#database--data-storage)
5. [Authentication & Authorization](#authentication--authorization)
6. [Project Structure](#project-structure)
7. [How to Start the Application](#how-to-start-the-application)
8. [API Endpoints Reference](#api-endpoints-reference)
9. [Key Components Explained](#key-components-explained)
10. [Data Flow Examples](#data-flow-examples)

---

## Overview

**QuizApp** is a full-featured university quiz platform built with Node.js and MongoDB. It supports two user roles:

- **Students**: Take quizzes, view results, track performance
- **Administrators**: Create quizzes, manage questions, view analytics, export results

### Core Features

- **Secure Authentication**: JWT-based with access/refresh token pattern
- **Role-Based Access**: Students and Admins have different permissions
- **Quiz Management**: Support for 4 question types with auto-grading
- **Attempt Tracking**: Full audit trail with autosave functionality
- **Analytics**: Admin dashboard with statistics and CSV exports

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| **Backend** | Node.js + Express.js |
| **Database** | MongoDB (via Mongoose ODM) |
| **Authentication** | JWT (jsonwebtoken) |
| **Password Hashing** | bcrypt |
| **Frontend** | Vanilla JavaScript, HTML5, CSS3 |
| **Development** | nodemon |

### Dependencies

```json
{
  "express": "^4.18.2",        // Web framework
  "mongoose": "^8.0.3",         // MongoDB ODM
  "bcrypt": "^5.1.1",           // Password hashing
  "jsonwebtoken": "^9.0.2",     // JWT tokens
  "cookie-parser": "^1.4.6",    // Cookie parsing
  "cors": "^2.8.5",             // Cross-origin requests
  "dotenv": "^16.3.1"           // Environment variables
}
```

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       Client Browser                        │
│  (HTML/CSS/JS frontend served from /src/public)             │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓
┌─────────────────────────────────────────────────────────────┐
│                    Express Server                           │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Middleware: CORS, JSON, Cookies, Auth              │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Routes: /auth, /quizzes, /attempts, /admin        │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Controllers: Business Logic                        │   │
│  │  - Auth, Quiz, Attempt, Admin, User                 │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Utils: JWT, Grading, Audit Logging                │   │
│  └─────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓
┌─────────────────────────────────────────────────────────────┐
│                    MongoDB Database                         │
│  Collections:                                              │
│  - users, quizzes, questions, attempts, auditlogs         │
└─────────────────────────────────────────────────────────────┘
```

### Request Flow

1. **Client** sends HTTP request
2. **Middleware** processes request (auth, validation)
3. **Route** matches endpoint to controller
4. **Controller** executes business logic
5. **Model** interacts with MongoDB
6. **Response** sent back to client

---

## Database & Data Storage

### Database Configuration

**MongoDB** is used as the primary datastore.

**Database Name**: `quizapp` (configured via `MONGO_URI` environment variable)

**Connection Strings**:
- **Local**: `mongodb://localhost:27017/quizapp`
- **Atlas**: `mongodb+srv://username:password@cluster.mongodb.net/quizapp`

### Collections Schema

#### 1. **users** Collection
Stores user accounts (students and admins).

```javascript
{
  _id: ObjectId,
  name: String,              // Full name
  email: String,             // Unique email
  passwordHash: String,      // Bcrypt hashed password
  role: String,              // 'student' | 'admin'
  isActive: Boolean,         // Account status
  refreshTokenHash: String,  // Hashed refresh token
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `email`, `role`

---

#### 2. **quizzes** Collection
Stores quiz metadata and settings.

```javascript
{
  _id: ObjectId,
  title: String,                    // Quiz title
  description: String,               // Instructions
  createdBy: ObjectId (ref: User),  // Admin who created it
  questions: [ObjectId (ref: Question)], // References
  status: String,                   // 'draft' | 'published' | 'archived'
  schedule: {
    startDate: Date,    // When quiz becomes available
    endDate: Date,      // When quiz closes
    timeLimit: Number   // Duration in seconds
  },
  settings: {
    allowRetakes: Boolean,
    showResultsImmediately: Boolean,
    shuffleQuestions: Boolean,
    shuffleOptions: Boolean
  },
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `createdBy`, `status`, `schedule.startDate`, `schedule.endDate`

---

#### 3. **questions** Collection
Stores individual quiz questions.

```javascript
{
  _id: ObjectId,
  quizId: ObjectId (ref: Quiz),     // Parent quiz
  type: String,                      // 'single' | 'multi' | 'short' | 'numeric'
  text: String,                      // Question text
  options: [{                        // Only for MCQ types
    id: String,                      // 'A', 'B', '1', etc.
    text: String
  }],
  answer: Mixed,                     // Correct answer(s)
  marks: Number,                     // Points for correct
  negativeMarks: Number,             // Points deducted for wrong
  numericTolerance: Number,          // For numeric questions
  explanation: String,               // Shown after grading
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `quizId`, `{ quizId, createdAt }`

**Question Types**:
- **single**: Multiple choice, one correct answer → `answer: "A"`
- **multi**: Multiple choice, multiple correct → `answer: ["A", "C"]`
- **short**: Text answer, manual grading → `answer: "reference answer"`
- **numeric**: Number answer, auto-graded with tolerance → `answer: 42`

---

#### 4. **attempts** Collection
Stores student quiz attempts.

```javascript
{
  _id: ObjectId,
  quizId: ObjectId (ref: Quiz),
  userId: ObjectId (ref: User),
  startedAt: Date,
  finishedAt: Date,              // null if in-progress
  durationSeconds: Number,
  answers: [{
    questionId: ObjectId,
    answer: Mixed,                // Student's answer
    isCorrect: Boolean,           // null if not graded
    score: Number,
    gradedAt: Date,
    gradedBy: ObjectId,           // Manual grader (if any)
    feedback: String,
    autosaved: Boolean
  }],
  totalScore: Number,
  maxScore: Number,
  graded: Boolean,                // All questions graded?
  grader: ObjectId (ref: User),   // Manual grader
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `userId`, `quizId`, `{ userId, quizId }`, `{ quizId, finishedAt }`

---

#### 5. **auditlogs** Collection
Audit trail for system events.

```javascript
{
  _id: ObjectId,
  actorId: ObjectId (ref: User),  // Who did it
  action: String,                 // Event type
  details: Mixed,                 // Additional data
  createdAt: Date                 // When it happened
}
```

**Common Actions**: `user_registered`, `user_login`, `quiz_created`, `quiz_published`, `quiz_attempt_started`, `quiz_attempt_submitted`, `quiz_graded`

**Indexes**: `actorId`, `action`, `{ actorId, createdAt }`

---

### Where Quizzes Are Stored

When an admin creates a quiz:

1. **Quiz metadata** → saved to `quizzes` collection
2. **Questions** → saved to `questions` collection with `quizId` reference
3. **Event logged** → `auditlogs` collection
4. **Data persists** in MongoDB database permanently

To access:
- **MongoDB Compass**: Connect to database, browse collections
- **Atlas UI**: Navigate to cluster, browse collections
- **Application**: Via API endpoints or admin dashboard

---

## Authentication & Authorization

### Token-Based Authentication (JWT)

The system uses **dual-token authentication** for security.

#### Token Types

| Token | Lifetime | Storage | Purpose |
|-------|----------|---------|---------|
| **Access Token** | 15 minutes | Browser memory (JavaScript variable) | Authenticate API requests |
| **Refresh Token** | 7 days | HttpOnly Cookie | Generate new access tokens |

#### Authentication Flow

```
┌─────────────────────────────────────────────────────────────┐
│                     1. Login/Register                       │
│  POST /api/v1/auth/login                                    │
│  Body: { email, password }                                  │
└────────────────────────┬────────────────────────────────────┘
                         ↓
         Server validates credentials
                         ↓
         Generate both tokens
                         ↓
┌─────────────────────────────────────────────────────────────┐
│  2. Store refresh token in cookie                           │
│  3. Return access token in response                         │
└────────────────────────┬────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│                   4. Use Access Token                       │
│  Header: Authorization: Bearer <access_token>               │
│  Valid for 15 minutes                                       │
└────────────────────────┬────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│             5. Access token expires                         │
│  Client calls: POST /api/v1/auth/refresh                    │
│  Server validates refresh token from cookie                 │
│  Returns new access token                                   │
└─────────────────────────────────────────────────────────────┘
```

#### Implementation Files

**`src/utils/jwt.js`** - Token generation/verification
```javascript
generateAccessToken(userId)     // Creates short-lived access token
generateRefreshToken(userId)    // Creates long-lived refresh token
verifyRefreshToken(token)       // Validates refresh token
```

**`src/middleware/auth.js`** - Authentication middleware
```javascript
authenticate(req, res, next)    // Verifies access token, adds req.user
requireAdmin(req, res, next)    // Checks if user is admin
```

#### Password Security

**`bcrypt`** is used to hash passwords with salt rounds = 10

```javascript
// On registration
const passwordHash = await bcrypt.hash(password, 10);

// On login
const isValid = await bcrypt.compare(password, user.passwordHash);
```

---

### Authorization (Role-Based Access Control)

Two user roles with different permissions:

#### Student Role
**Can**:
- View published quizzes
- Start quiz attempts
- Submit answers
- View own results and history

**Cannot**:
- Create/edit quizzes
- View admin analytics
- Access admin dashboard

#### Admin Role
**Can**:
- Do everything students can
- Create/edit/delete quizzes
- Publish/unpublish quizzes
- View all student attempts
- Export quiz statistics (CSV)
- Access admin dashboard

#### Middleware Application

```javascript
// In routes/ directory:

// Public endpoint
router.post('/login', authController.login);

// Requires authentication
router.get('/quizzes', authenticate, quizController.getAllQuizzes);

// Requires authentication + admin role
router.post('/quizzes', authenticate, requireAdmin, quizController.createQuiz);
```

---

## Project Structure

```
QuizApp/
│
├── src/                              # Source code
│   ├── index.js                      # Main server entry point
│   │
│   ├── db/
│   │   └── connect.js                # MongoDB connection setup
│   │
│   ├── models/                       # Mongoose schemas
│   │   ├── User.js                   # User model (student/admin)
│   │   ├── Quiz.js                   # Quiz model
│   │   ├── Question.js               # Question model
│   │   ├── Attempt.js                # Attempt model
│   │   └── AuditLog.js               # Audit log model
│   │
│   ├── controllers/                  # Business logic
│   │   ├── authController.js         # Register, login, logout, refresh
│   │   ├── userController.js         # User profile
│   │   ├── quizController.js         # CRUD operations for quizzes
│   │   ├── attemptController.js      # Start, submit, view attempts
│   │   └── adminController.js        # Analytics, exports, stats
│   │
│   ├── routes/                       # Express route definitions
│   │   ├── auth.js                   # POST /register, /login, /refresh, /logout
│   │   ├── users.js                  # GET /me (profile)
│   │   ├── quizzes.js                # Quiz CRUD + start attempt
│   │   ├── attempts.js               # Attempt operations
│   │   └── admin.js                  # Admin-only endpoints
│   │
│   ├── middleware/
│   │   └── auth.js                   # authenticate & requireAdmin middleware
│   │
│   ├── utils/                        # Helper functions
│   │   ├── jwt.js                    # Token generation/verification
│   │   ├── grading.js                # Auto-grading logic
│   │   └── auditLogger.js            # Event logging
│   │
│   └── public/                       # Frontend static files
│       ├── index.html                # Landing page
│       ├── login.html                # Login page
│       ├── register.html             # Registration page
│       ├── student-dashboard.html    # Student main page
│       ├── quiz-player.html          # Quiz taking interface
│       ├── quiz-results.html         # Results display
│       ├── admin-dashboard.html      # Admin main page
│       ├── admin-quiz-details.html   # Quiz management
│       ├── config.js                 # API configuration
│       └── styles.css                # Global styles
│
├── scripts/                          # Utility scripts
│   ├── create-admin.js               # Create admin user
│   └── test-db-connection.js         # Test MongoDB connection
│
├── tests/
│   └── manual.md                     # Manual testing guide with curl examples
│
├── .env                              # Environment variables (NOT committed)
├── .gitignore                        # Git ignore rules
├── package.json                      # Dependencies and scripts
├── README.md                         # Setup instructions
├── CHANGES.md                        # Change log
└── ARCHITECTURE_GUIDE.md             # This file
```

---

## How to Start the Application

### Prerequisites

- **Node.js** v14 or higher
- **MongoDB** (local or Atlas account)
- **npm** or yarn

### Step-by-Step Setup

#### 1. Install Dependencies

```bash
cd QuizApp
npm install
```

#### 2. Environment Setup

Create `.env` file in root directory:

```env
PORT=4000
MONGO_URI=mongodb://localhost:27017/quizapp    # or Atlas connection string
JWT_ACCESS_SECRET=<generate-secret>            # Run command below
JWT_REFRESH_SECRET=<generate-secret>           # Run command below
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=7d
COOKIE_DOMAIN=localhost
COOKIE_SECURE=false                            # true in production
```

**Generate JWT secrets** (run twice):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### 3. Database Setup

**Option A: Local MongoDB**

1. Install MongoDB Community Edition
2. Start MongoDB service
3. Set `MONGO_URI=mongodb://localhost:27017/quizapp` in `.env`

**Option B: MongoDB Atlas** (Cloud)

1. Create account at https://www.mongodb.com/cloud/atlas
2. Create cluster (free tier available)
3. Create database user and whitelist IP (0.0.0.0/0 for development)
4. Copy connection string to `MONGO_URI` in `.env`

**Test connection**:

```bash
npm run test-db
```

#### 4. Create Admin User

```bash
npm run create-admin
```

Follow prompts to enter admin details.

#### 5. Start Server

**Development mode** (auto-reload on changes):

```bash
npm run dev
```

**Production mode**:

```bash
npm start
```

Server starts on `http://localhost:4000`

#### 6. Verify Installation

- Open `http://localhost:4000` in browser
- You should see the landing page
- Check server console for connection success

---

## API Endpoints Reference

### Base URL

```
http://localhost:4000/api/v1
```

### Authentication Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/auth/register` | No | Register new student |
| POST | `/auth/login` | No | Login user |
| POST | `/auth/refresh` | No (cookie) | Refresh access token |
| POST | `/auth/logout` | Yes | Logout and invalidate refresh token |

### Quiz Endpoints

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/quizzes` | Yes | Any | List all quizzes (published for students) |
| GET | `/quizzes/:id` | Yes | Any | Get quiz details |
| POST | `/quizzes` | Yes | Admin | Create new quiz |
| PUT | `/quizzes/:id` | Yes | Admin | Update quiz |
| DELETE | `/quizzes/:id` | Yes | Admin | Delete quiz |
| POST | `/quizzes/:id/publish` | Yes | Admin | Toggle publish status |

### Attempt Endpoints

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| POST | `/quizzes/:id/start` | Yes | Student | Start new attempt |
| POST | `/attempts/:id/answer` | Yes | Student | Save/autosave answer |
| POST | `/attempts/:id/submit` | Yes | Student | Submit attempt |
| GET | `/attempts/:id` | Yes | Student | Get attempt details |
| GET | `/attempts/users/:userId/attempts` | Yes | Student | Get user's attempts |

### Admin Endpoints

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/admin/quizzes/:id/stats` | Yes | Admin | Get quiz statistics |
| GET | `/admin/exports/quizzes/:id/csv` | Yes | Admin | Export results as CSV |
| GET | `/admin/students/:userId/reports` | Yes | Admin | Get student reports |

### User Endpoints

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/users/me` | Yes | Any | Get current user profile |

**Request Headers**:

```
Authorization: Bearer <access_token>
Content-Type: application/json
```

---

## Key Components Explained

### 1. **src/index.js** - Server Entry Point

**Responsibilities**:
- Loads environment variables
- Initializes Express app
- Configures middleware (CORS, JSON parser, cookies, static files)
- Registers all route modules
- Connects to MongoDB
- Starts HTTP server

**Key Code**:
```javascript
// Middleware
app.use(cors({ credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static('src/public'));

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/quizzes', quizRoutes);
app.use('/api/v1/attempts', attemptRoutes);
app.use('/api/v1/admin', adminRoutes);
```

---

### 2. **src/db/connect.js** - Database Connection

**Responsibilities**:
- Establishes MongoDB connection
- Handles connection events (error, disconnect)
- Graceful shutdown on SIGINT

**Key Code**:
```javascript
await mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});
```

---

### 3. **Models** (Mongoose Schemas)

**Purpose**: Define data structure and validation rules for MongoDB documents.

**Key Models**:
- **User**: Authentication data, role-based access
- **Quiz**: Quiz metadata, settings, scheduling
- **Question**: Question content, answers, grading rules
- **Attempt**: Student submissions, scores, timestamps
- **AuditLog**: System event tracking

**Example** (Quiz model):
```javascript
const quizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  status: { type: String, enum: ['draft', 'published', 'archived'] },
  createdBy: { type: ObjectId, ref: 'User', required: true }
});
```

---

### 4. **Controllers** - Business Logic

**Purpose**: Handle HTTP requests, interact with models, return responses.

**Key Controllers**:

**authController.js**:
- `register()`: Create student account, hash password, generate tokens
- `login()`: Validate credentials, generate tokens, set cookie
- `refresh()`: Validate refresh token, generate new access token
- `logout()`: Clear refresh token

**quizController.js**:
- `getAllQuizzes()`: List quizzes (filter by role)
- `createQuiz()`: Create quiz + questions (admin only)
- `updateQuiz()`: Modify quiz/questions (admin only)
- `publishQuiz()`: Toggle published status

**attemptController.js**:
- `startAttempt()`: Create attempt, load questions (hide answers)
- `saveAnswer()`: Update answer (autosave every 10s)
- `submitAttempt()`: Finish attempt, auto-grade, calculate scores
- `getAttempt()`: Return attempt with results

**adminController.js**:
- `getQuizStats()`: Calculate statistics for a quiz
- `exportCSV()`: Generate CSV export of attempts

---

### 5. **Middleware** - Request Interceptors

**Purpose**: Process requests before reaching controllers.

**authenticate** (`src/middleware/auth.js`):
```javascript
// Verifies access token from Authorization header
// Adds req.user with user info
// Returns 401 if invalid/expired
```

**requireAdmin**:
```javascript
// Checks if req.user.role === 'admin'
// Returns 403 if not admin
// Must be used AFTER authenticate
```

---

### 6. **Utils** - Helper Functions

**jwt.js**:
- `generateAccessToken(userId)`: Creates 15-minute access token
- `generateRefreshToken(userId)`: Creates 7-day refresh token
- `verifyRefreshToken(token)`: Validates refresh token

**grading.js**:
- `gradeQuestion(question, userAnswer)`: Grades a single question
  - **single**: Exact string match
  - **multi**: Array comparison
  - **numeric**: Tolerance-based comparison
  - **short**: Returns null (manual grading)
- `gradeAttempt(attempt, questions)`: Grades entire attempt, calculates totals

**auditLogger.js**:
- `logEvent(actorId, action, details)`: Writes event to auditlogs collection

---

## Data Flow Examples

### Example 1: Student Takes a Quiz

```
1. Student clicks "Start Quiz"
   ↓
2. Browser: POST /api/v1/quizzes/:id/start
   Header: Authorization: Bearer <access_token>
   ↓
3. Server: authenticate middleware verifies token
   ↓
4. Server: attemptController.startAttempt()
   - Find quiz by ID
   - Check if published and available
   - Check retake permissions
   - Create Attempt document
   - Load questions (hide answers)
   - Log event: quiz_attempt_started
   ↓
5. Response: { attempt, quiz, questions (no answers), timeRemaining }
   ↓
6. Browser: Display quiz interface
   ↓
7. Student answers a question
   ↓
8. Browser: POST /api/v1/attempts/:id/answer
   Body: { questionId, answer }
   ↓
9. Server: attemptController.saveAnswer()
   - Find attempt
   - Update answer in answers array
   - Save Attempt document
   ↓
10. Response: { success: true }
   ↓
11. Student clicks "Submit"
   ↓
12. Browser: POST /api/v1/attempts/:id/submit
   ↓
13. Server: attemptController.submitAttempt()
    - Find attempt
    - Set finishedAt = now
    - Load questions with answers
    - Call grading.gradeAttempt()
    - Calculate total scores
    - Log event: quiz_attempt_submitted
    ↓
14. Response: { attempt, quiz, results }
   ↓
15. Browser: Display results page
```

---

### Example 2: Admin Creates a Quiz

```
1. Admin fills quiz form
   ↓
2. Browser: POST /api/v1/quizzes
   Header: Authorization: Bearer <access_token>
   Body: { title, description, questions[], settings }
   ↓
3. Server: authenticate + requireAdmin middlewares
   ↓
4. Server: quizController.createQuiz()
   - Validate title
   - Create Quiz document
   - Loop: Create Question documents (insertMany)
   - Update quiz.questions with question IDs
   - Log event: quiz_created
   ↓
5. Response: { quiz: { populated with questions } }
   ↓
6. Admin sees "Quiz created successfully"
   ↓
7. Admin clicks "Publish"
   ↓
8. Browser: POST /api/v1/quizzes/:id/publish
   ↓
9. Server: quizController.publishQuiz()
    - Find quiz
    - Toggle status (draft ↔ published)
    - Log event: quiz_published
   ↓
10. Response: { quiz }
   ↓
11. Quiz is now visible to students
```

---

### Example 3: Token Refresh Flow

```
1. Access token expires (after 15 minutes)
   ↓
2. Browser: API call returns 401 Unauthorized
   ↓
3. Frontend: Catches 401 error
   ↓
4. Browser: POST /api/v1/auth/refresh
   Cookie: refreshToken=<token>
   ↓
5. Server: authController.refresh()
   - Read refresh token from cookie
   - Verify token signature
   - Find user
   - Compare with stored hash
   - Generate new access token
   ↓
6. Response: { accessToken, user }
   ↓
7. Browser: Store new access token
   ↓
8. Retry original API call with new token
   ↓
9. Request succeeds
```

---

## Important Notes

### Security

- **Passwords**: Always hashed with bcrypt (never stored plain text)
- **Tokens**: Access tokens short-lived (15m), refresh tokens in HttpOnly cookies
- **Authorization**: Admin routes protected with middleware
- **MongoDB**: Use authentication in production
- **HTTPS**: Required in production (COOKIE_SECURE=true)

### Database

- **Collections**: Created automatically on first insert
- **Relationships**: Managed via ObjectId references
- **Indexes**: Defined for performance (email, quizId, userId, etc.)
- **Audit Trail**: All critical events logged to auditlogs

### Development

- **Environment Variables**: Must be set in `.env` file
- **Logging**: Console logs for debugging
- **Error Handling**: Try-catch blocks, 404/500 middleware
- **Auto-reload**: nodemon in development mode

### Deployment

- **Environment**: Set NODE_ENV=production
- **HTTPS**: Configure TLS certificates
- **MongoDB**: Use Atlas or secured local instance
- **CORS**: Update origin whitelist
- **Monitoring**: Check logs, monitor database connections

---

## Troubleshooting

### Common Issues

**"MongoDB connection failed"**
- Check MONGO_URI in .env
- Verify MongoDB is running (local) or cluster is active (Atlas)
- Check IP whitelist (Atlas)

**"JWT secret missing"**
- Verify JWT_ACCESS_SECRET and JWT_REFRESH_SECRET in .env
- Generate new secrets if needed

**"Access denied" (403)**
- Check user role (admin required)
- Verify requireAdmin middleware is applied

**"Token expired"**
- Normal after 15 minutes
- Frontend should call /auth/refresh automatically

**"Quiz not found" (404)**
- Check quiz ID is correct
- Verify quiz exists in database
- Check user has permission to view it

---

## Additional Resources

- **Setup Instructions**: See `README.md`
- **API Testing**: See `tests/manual.md` for curl examples
- **Change Log**: See `CHANGES.md` for recent updates
- **Database Models**: See `src/models/` directory
- **Mongoose Docs**: https://mongoosejs.com/docs/
- **Express Docs**: https://expressjs.com/
- **JWT Docs**: https://github.com/auth0/node-jsonwebtoken

---

## Quick Reference

### File Responsibilities

| File | Purpose |
|------|---------|
| `src/index.js` | Server startup, route registration |
| `src/models/*.js` | Database schemas |
| `src/controllers/*.js` | Business logic |
| `src/routes/*.js` | URL mapping |
| `src/middleware/auth.js` | Authentication/authorization |
| `src/utils/jwt.js` | Token generation |
| `src/utils/grading.js` | Auto-grading logic |
| `src/utils/auditLogger.js` | Event logging |
| `.env` | Configuration (not in git) |
| `package.json` | Dependencies |

### NPM Scripts

```bash
npm start           # Start server (production)
npm run dev         # Start with auto-reload (development)
npm run create-admin # Create admin user
npm run test-db     # Test MongoDB connection
```

### Environment Variables

```env
PORT                    # Server port (default: 4000)
MONGO_URI              # MongoDB connection string
JWT_ACCESS_SECRET      # Access token signing key
JWT_REFRESH_SECRET     # Refresh token signing key
ACCESS_TOKEN_EXPIRES   # Access token lifetime (default: 15m)
REFRESH_TOKEN_EXPIRES  # Refresh token lifetime (default: 7d)
COOKIE_DOMAIN          # Cookie domain (default: localhost)
COOKIE_SECURE          # HTTPS-only cookies (default: false)
```

---

## Summary

**QuizApp** is a well-structured, secure quiz platform built on Node.js and MongoDB. Key highlights:

✅ **Secure Authentication**: JWT-based dual-token system  
✅ **Role-Based Access**: Students and Admins have different permissions  
✅ **Auto-Grading**: Supports 3 auto-gradable question types  
✅ **Audit Trail**: Complete event logging for accountability  
✅ **Modern Stack**: Express, Mongoose, RESTful API  
✅ **Clean Architecture**: Separation of concerns (MVC pattern)

This guide should serve as your entry point into the codebase. For specific implementation details, refer to the source files mentioned throughout this document.

---

**Happy Coding! 🚀**

