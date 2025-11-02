# Manual Testing Guide

This document provides curl commands and examples for testing all API endpoints.

## Prerequisites

1. Server running on `http://localhost:4000`
2. MongoDB connected
3. Admin user created (see README.md)

## Base URL

```bash
BASE_URL="http://localhost:4000"
```

---

## 1. Authentication Endpoints

### 1.1 Register Student

```bash
curl -X POST http://localhost:4000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice Student",
    "email": "alice@example.com",
    "password": "Passw0rd123!"
  }' \
  -c cookies.txt
```

**Expected Response:**
```json
{
  "message": "Registration successful",
  "user": {
    "id": "...",
    "name": "Alice Student",
    "email": "alice@example.com",
    "role": "student"
  },
  "accessToken": "eyJhbGc..."
}
```

**Save the `accessToken` for subsequent requests.**

---

### 1.2 Login

```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "Passw0rd123!"
  }' \
  -c cookies.txt
```

**Expected Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "...",
    "name": "Alice Student",
    "email": "alice@example.com",
    "role": "student"
  },
  "accessToken": "eyJhbGc..."
}
```

---

### 1.3 Refresh Token

```bash
curl -X POST http://localhost:4000/api/v1/auth/refresh \
  -b cookies.txt
```

**Expected Response:**
```json
{
  "accessToken": "eyJhbGc...",
  "user": {
    "id": "...",
    "name": "Alice Student",
    "email": "alice@example.com",
    "role": "student"
  }
}
```

---

### 1.4 Logout

```bash
ACCESS_TOKEN="your_access_token_here"

curl -X POST http://localhost:4000/api/v1/auth/logout \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -b cookies.txt \
  -c cookies.txt
```

**Expected Response:**
```json
{
  "message": "Logout successful"
}
```

---

## 2. User Endpoints

### 2.1 Get Current User

```bash
ACCESS_TOKEN="your_access_token_here"

curl -X GET http://localhost:4000/api/v1/users/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "user": {
    "id": "...",
    "name": "Alice Student",
    "email": "alice@example.com",
    "role": "student",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## 3. Quiz Endpoints (Student)

### 3.1 List Available Quizzes

```bash
ACCESS_TOKEN="your_access_token_here"

curl -X GET http://localhost:4000/api/v1/quizzes \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "quizzes": [
    {
      "_id": "...",
      "title": "Math Quiz 1",
      "description": "Basic algebra quiz",
      "questionCount": 10,
      "isAvailable": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

---

### 3.2 Get Quiz Details

```bash
ACCESS_TOKEN="your_access_token_here"
QUIZ_ID="your_quiz_id_here"

curl -X GET http://localhost:4000/api/v1/quizzes/$QUIZ_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "quiz": {
    "_id": "...",
    "title": "Math Quiz 1",
    "description": "Basic algebra quiz",
    "questions": [
      {
        "_id": "...",
        "type": "single",
        "text": "What is 2+2?",
        "options": [
          {"id": "A", "text": "3"},
          {"id": "B", "text": "4"},
          {"id": "C", "text": "5"}
        ]
      }
    ],
    "maxScore": 10,
    "isAvailable": true
  }
}
```

---

## 4. Quiz Attempt Endpoints

### 4.1 Start Quiz Attempt

```bash
ACCESS_TOKEN="your_access_token_here"
QUIZ_ID="your_quiz_id_here"

curl -X POST http://localhost:4000/api/v1/quizzes/$QUIZ_ID/start \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "attempt": {
    "_id": "...",
    "quizId": "...",
    "userId": "...",
    "startedAt": "2024-01-01T00:00:00.000Z",
    "finishedAt": null,
    "answers": []
  },
  "quiz": {...},
  "questions": [...],
  "timeRemaining": 3600
}
```

**Save the `attempt._id` for subsequent requests.**

---

### 4.2 Save Answer (Autosave)

```bash
ACCESS_TOKEN="your_access_token_here"
ATTEMPT_ID="your_attempt_id_here"
QUESTION_ID="your_question_id_here"

# For single choice
curl -X POST http://localhost:4000/api/v1/attempts/$ATTEMPT_ID/answer \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questionId": "'$QUESTION_ID'",
    "answer": "B"
  }'

# For multiple choice
curl -X POST http://localhost:4000/api/v1/attempts/$ATTEMPT_ID/answer \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questionId": "'$QUESTION_ID'",
    "answer": ["A", "C"]
  }'

# For numeric
curl -X POST http://localhost:4000/api/v1/attempts/$ATTEMPT_ID/answer \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questionId": "'$QUESTION_ID'",
    "answer": 42
  }'

# For short answer
curl -X POST http://localhost:4000/api/v1/attempts/$ATTEMPT_ID/answer \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questionId": "'$QUESTION_ID'",
    "answer": "This is my answer"
  }'
```

**Expected Response:**
```json
{
  "message": "Answer saved",
  "answer": {
    "questionId": "...",
    "answer": "B",
    "autosaved": true
  }
}
```

---

### 4.3 Submit Attempt

```bash
ACCESS_TOKEN="your_access_token_here"
ATTEMPT_ID="your_attempt_id_here"

curl -X POST http://localhost:4000/api/v1/attempts/$ATTEMPT_ID/submit \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "message": "Attempt submitted successfully",
  "attempt": {
    "_id": "...",
    "totalScore": 8,
    "maxScore": 10,
    "graded": true,
    "finishedAt": "2024-01-01T00:30:00.000Z"
  },
  "questions": [...],
  "result": {
    "totalScore": 8,
    "maxScore": 10,
    "percentage": "80.00",
    "allGraded": true
  }
}
```

---

### 4.4 Get Attempt Details

```bash
ACCESS_TOKEN="your_access_token_here"
ATTEMPT_ID="your_attempt_id_here"

curl -X GET http://localhost:4000/api/v1/attempts/$ATTEMPT_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "attempt": {
    "_id": "...",
    "quizId": {...},
    "userId": {...},
    "totalScore": 8,
    "maxScore": 10,
    "graded": true,
    "finishedAt": "2024-01-01T00:30:00.000Z"
  },
  "questions": [...],
  "result": {
    "totalScore": 8,
    "maxScore": 10,
    "percentage": "80.00",
    "allGraded": true
  }
}
```

---

### 4.5 Get User Attempts

```bash
ACCESS_TOKEN="your_access_token_here"
USER_ID="your_user_id_here"

curl -X GET http://localhost:4000/api/v1/attempts/users/$USER_ID/attempts \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "attempts": [
    {
      "_id": "...",
      "quizId": {
        "_id": "...",
        "title": "Math Quiz 1"
      },
      "totalScore": 8,
      "maxScore": 10,
      "finishedAt": "2024-01-01T00:30:00.000Z"
    }
  ]
}
```

---

## 5. Admin Quiz Management

### 5.1 Create Quiz

```bash
ACCESS_TOKEN="admin_access_token_here"

curl -X POST http://localhost:4000/api/v1/quizzes \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Math Quiz 1",
    "description": "Basic algebra quiz",
    "questions": [
      {
        "type": "single",
        "text": "What is 2+2?",
        "options": [
          {"id": "A", "text": "3"},
          {"id": "B", "text": "4"},
          {"id": "C", "text": "5"}
        ],
        "answer": "B",
        "marks": 1,
        "explanation": "2+2 equals 4"
      },
      {
        "type": "multi",
        "text": "Which are prime numbers?",
        "options": [
          {"id": "A", "text": "2"},
          {"id": "B", "text": "3"},
          {"id": "C", "text": "4"},
          {"id": "D", "text": "5"}
        ],
        "answer": ["A", "B", "D"],
        "marks": 2,
        "negativeMarks": 0.5
      },
      {
        "type": "numeric",
        "text": "What is the square root of 16?",
        "answer": 4,
        "marks": 1,
        "numericTolerance": 0.1
      },
      {
        "type": "short",
        "text": "Explain the Pythagorean theorem.",
        "answer": "Reference answer for manual grading",
        "marks": 3
      }
    ],
    "schedule": {
      "startDate": null,
      "endDate": null,
      "timeLimit": 3600
    },
    "settings": {
      "allowRetakes": false,
      "showResultsImmediately": true,
      "shuffleQuestions": false,
      "shuffleOptions": false
    }
  }'
```

**Expected Response:**
```json
{
  "quiz": {
    "_id": "...",
    "title": "Math Quiz 1",
    "description": "Basic algebra quiz",
    "status": "draft",
    "questions": [...],
    "createdBy": "..."
  }
}
```

**Save the `quiz._id` for subsequent requests.**

---

### 5.2 Update Quiz

```bash
ACCESS_TOKEN="admin_access_token_here"
QUIZ_ID="your_quiz_id_here"

curl -X PUT http://localhost:4000/api/v1/quizzes/$QUIZ_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Math Quiz 1",
    "description": "Updated description"
  }'
```

---

### 5.3 Publish Quiz

```bash
ACCESS_TOKEN="admin_access_token_here"
QUIZ_ID="your_quiz_id_here"

curl -X POST http://localhost:4000/api/v1/quizzes/$QUIZ_ID/publish \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "published"
  }'
```

**Expected Response:**
```json
{
  "message": "Quiz published successfully",
  "quiz": {...}
}
```

---

### 5.4 Unpublish Quiz

```bash
ACCESS_TOKEN="admin_access_token_here"
QUIZ_ID="your_quiz_id_here"

curl -X POST http://localhost:4000/api/v1/quizzes/$QUIZ_ID/publish \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "draft"
  }'
```

---

### 5.5 Delete Quiz

```bash
ACCESS_TOKEN="admin_access_token_here"
QUIZ_ID="your_quiz_id_here"

curl -X DELETE http://localhost:4000/api/v1/quizzes/$QUIZ_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "message": "Quiz deleted successfully"
}
```

---

## 6. Admin Analytics & Export

### 6.1 Get Quiz Statistics

```bash
ACCESS_TOKEN="admin_access_token_here"
QUIZ_ID="your_quiz_id_here"

curl -X GET http://localhost:4000/api/v1/admin/quizzes/$QUIZ_ID/stats \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "quiz": {
    "id": "...",
    "title": "Math Quiz 1",
    "maxScore": 10
  },
  "statistics": {
    "totalAttempts": 25,
    "maxScore": 10,
    "averageScore": "7.50",
    "averagePercentage": "75.00",
    "scoreDistribution": {
      "excellent": 5,
      "good": 10,
      "average": 7,
      "poor": 3
    },
    "questionStats": [...]
  },
  "recentAttempts": [...]
}
```

---

### 6.2 Export Quiz CSV

```bash
ACCESS_TOKEN="admin_access_token_here"
QUIZ_ID="your_quiz_id_here"

curl -X GET http://localhost:4000/api/v1/admin/exports/quizzes/$QUIZ_ID/csv \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -o quiz-export.csv
```

**Expected:** CSV file downloaded as `quiz-export.csv`

**CSV Format:**
```csv
attemptId,userId,userEmail,userName,quizId,quizTitle,totalScore,maxScore,percent,startedAt,finishedAt,durationSeconds
...
```

---

### 6.3 Get Student Reports

```bash
ACCESS_TOKEN="admin_access_token_here"
USER_ID="student_user_id_here"

curl -X GET http://localhost:4000/api/v1/admin/students/$USER_ID/reports \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "student": {
    "id": "...",
    "name": "Alice Student",
    "email": "alice@example.com"
  },
  "reports": [
    {
      "quizId": "...",
      "quizTitle": "Math Quiz 1",
      "attempts": [...],
      "bestScore": 8,
      "averageScore": "7.50",
      "totalAttempts": 2
    }
  ]
}
```

---

## Testing Workflow

### Complete Student Flow

1. Register student
2. Login and get access token
3. List available quizzes
4. Get quiz details
5. Start quiz attempt
6. Save answers (autosave)
7. Submit attempt
8. Get attempt results

### Complete Admin Flow

1. Login as admin
2. Create quiz with questions
3. Publish quiz
4. View quiz statistics
5. Export CSV
6. Get student reports

---

## Error Responses

All endpoints may return error responses in this format:

```json
{
  "error": "Error message here"
}
```

**Common HTTP Status Codes:**
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error

---

## Notes

1. Replace `your_access_token_here` with actual JWT access token from login/register
2. Replace `your_quiz_id_here`, `your_attempt_id_here`, etc. with actual IDs from responses
3. Use `-c cookies.txt` and `-b cookies.txt` flags to maintain session cookies
4. For Windows PowerShell, use backticks (`) for line continuation
5. All timestamps are in ISO 8601 format (UTC)

---

**Last Updated**: Initial Release

