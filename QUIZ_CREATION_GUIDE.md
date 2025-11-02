# How to Create a Quiz (Admin Guide)

Currently, quiz creation is done via the **API** because building a full quiz creation UI is complex. Here are **3 easy ways** to create quizzes:

---

## Method 1: Browser Console (Easiest) ⭐ **RECOMMENDED**

This is the simplest method - use your browser's developer console while logged into the admin dashboard.

### Steps:

1. **Login as admin** at http://localhost:4000/admin-dashboard.html

2. **Open browser console** (Press `F12` or `Ctrl+Shift+I` or `Cmd+Option+I` on Mac)

3. **Copy and paste** this helper function into the console:

```javascript
async function createQuiz(quizData) {
  const token = sessionStorage.getItem('accessToken');
  if (!token) {
    console.error('❌ Not logged in! Please login first.');
    return;
  }
  
  try {
    const response = await fetch('http://localhost:4000/api/v1/quizzes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(quizData)
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Quiz created successfully!', data);
      alert('Quiz created! Refresh the page to see it.');
      return data;
    } else {
      console.error('❌ Error:', data.error);
      alert('Error: ' + data.error);
    }
  } catch (error) {
    console.error('❌ Network error:', error);
    alert('Network error. Check console for details.');
  }
}
```

4. **Create a quiz** by calling the function with quiz data:

```javascript
createQuiz({
  title: "Math Quiz 1",
  description: "Basic algebra and arithmetic",
  questions: [
    {
      type: "single",
      text: "What is 2 + 2?",
      options: [
        {id: "A", text: "3"},
        {id: "B", text: "4"},
        {id: "C", text: "5"}
      ],
      answer: "B",
      marks: 1,
      explanation: "2 + 2 equals 4"
    },
    {
      type: "single",
      text: "What is 5 × 3?",
      options: [
        {id: "A", text: "10"},
        {id: "B", text: "15"},
        {id: "C", text: "20"}
      ],
      answer: "B",
      marks: 1,
      explanation: "5 multiplied by 3 equals 15"
    }
  ],
  schedule: {
    startDate: null,  // Available immediately
    endDate: null,    // No end date
    timeLimit: 1800   // 30 minutes in seconds
  },
  settings: {
    allowRetakes: false,
    showResultsImmediately: true,
    shuffleQuestions: false,
    shuffleOptions: false
  }
});
```

5. **Refresh the admin dashboard** to see your new quiz

---

## Method 2: Using curl (Command Line)

If you prefer command line tools:

1. **Get your access token**:
   - Login as admin in browser
   - Open browser console (F12)
   - Run: `sessionStorage.getItem('accessToken')`
   - Copy the token

2. **Create quiz with curl**:

```bash
curl -X POST http://localhost:4000/api/v1/quizzes \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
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
        "marks": 1
      }
    ]
  }'
```

---

## Method 3: Using Postman or Similar Tool

1. Create a POST request to: `http://localhost:4000/api/v1/quizzes`
2. Add header: `Authorization: Bearer YOUR_TOKEN_HERE`
3. Add header: `Content-Type: application/json`
4. Paste quiz JSON in body
5. Send request

---

## Question Types Explained

### 1. Single Choice (`"type": "single"`)
Multiple choice with one correct answer.

```javascript
{
  type: "single",
  text: "What is the capital of France?",
  options: [
    {id: "A", text: "London"},
    {id: "B", text: "Paris"},
    {id: "C", text: "Berlin"}
  ],
  answer: "B",  // ID of correct option
  marks: 1,
  explanation: "Paris is the capital of France"
}
```

### 2. Multiple Choice (`"type": "multi"`)
Multiple choice with multiple correct answers.

```javascript
{
  type: "multi",
  text: "Which are prime numbers?",
  options: [
    {id: "A", text: "2"},
    {id: "B", text: "3"},
    {id: "C", text: "4"},
    {id: "D", text: "5"}
  ],
  answer: ["A", "B", "D"],  // Array of correct option IDs
  marks: 2,
  negativeMarks: 0.5,  // Points deducted for wrong answer
  explanation: "2, 3, and 5 are prime numbers"
}
```

### 3. Numeric (`"type": "numeric"`)
Numeric answer with optional tolerance.

```javascript
{
  type: "numeric",
  text: "What is the square root of 16?",
  answer: 4,  // Numeric value
  marks: 1,
  numericTolerance: 0.1,  // Accept answers within 0.1 of correct answer
  explanation: "The square root of 16 is 4"
}
```

### 4. Short Answer (`"type": "short"`)
Text answer requiring manual grading.

```javascript
{
  type: "short",
  text: "Explain the Pythagorean theorem.",
  answer: "Reference answer for manual grading",  // Not used for auto-grading
  marks: 3,
  explanation: "The theorem states that a² + b² = c²"
}
```

---

## Quiz Settings Explained

```javascript
schedule: {
  startDate: null,        // ISO date string or null for immediate availability
  endDate: null,          // ISO date string or null for no end date
  timeLimit: 3600         // Time limit in seconds (3600 = 1 hour)
}

settings: {
  allowRetakes: false,              // Can students retake this quiz?
  showResultsImmediately: true,     // Show results right after submission?
  shuffleQuestions: false,          // Randomize question order?
  shuffleOptions: false             // Randomize option order?
}
```

### Example with dates:
```javascript
schedule: {
  startDate: "2024-01-15T09:00:00Z",  // Available from Jan 15, 9 AM
  endDate: "2024-01-20T23:59:59Z",    // Until Jan 20, 11:59 PM
  timeLimit: 1800                      // 30 minutes per attempt
}
```

---

## Complete Example Quiz

```javascript
createQuiz({
  title: "Introduction to JavaScript",
  description: "Test your knowledge of JavaScript basics",
  questions: [
    {
      type: "single",
      text: "What keyword is used to declare a variable in JavaScript?",
      options: [
        {id: "A", text: "var"},
        {id: "B", text: "let"},
        {id: "C", text: "const"},
        {id: "D", text: "All of the above"}
      ],
      answer: "D",
      marks: 1,
      explanation: "JavaScript supports var, let, and const for variable declaration"
    },
    {
      type: "multi",
      text: "Which of the following are JavaScript data types?",
      options: [
        {id: "A", text: "String"},
        {id: "B", text: "Number"},
        {id: "C", text: "Boolean"},
        {id: "D", text: "Float"}
      ],
      answer: ["A", "B", "C"],
      marks: 2,
      negativeMarks: 0.5,
      explanation: "String, Number, and Boolean are JavaScript primitives. Float is not a separate type."
    },
    {
      type: "numeric",
      text: "What is the result of Math.sqrt(25)?",
      answer: 5,
      marks: 1,
      numericTolerance: 0,
      explanation: "The square root of 25 is 5"
    },
    {
      type: "short",
      text: "Explain the difference between == and === in JavaScript.",
      answer: "Reference: == performs type coercion, === checks strict equality",
      marks: 3,
      explanation: "== compares values with type coercion, === compares both value and type"
    }
  ],
  schedule: {
    startDate: null,
    endDate: null,
    timeLimit: 2400  // 40 minutes
  },
  settings: {
    allowRetakes: true,
    showResultsImmediately: true,
    shuffleQuestions: false,
    shuffleOptions: true  // Shuffle options to prevent cheating
  }
});
```

---

## After Creating a Quiz

1. **View the quiz**: Refresh admin dashboard - quiz appears in "Draft" status
2. **Publish the quiz**: Click "Publish" button to make it available to students
3. **Test the quiz**: Login as a student and try taking it
4. **View statistics**: Click "View" on the quiz to see analytics

---

## Publishing a Quiz

After creating a quiz, you need to **publish** it for students to see it:

1. Go to admin dashboard
2. Find your quiz in the list
3. Click **"Publish"** button
4. The quiz status changes to "Published"
5. Students can now see and take the quiz

---

## Troubleshooting

**Quiz not showing?**
- Make sure you refreshed the admin dashboard
- Check browser console for errors

**Can't create quiz?**
- Verify you're logged in as admin
- Check that your access token is valid
- Ensure all required fields are provided (title is minimum)

**Students can't see quiz?**
- Quiz must be in "Published" status (not "Draft")
- Check quiz schedule (startDate/endDate)
- Verify student is logged in

---

**Need help?** Check `tests/manual.md` for detailed API documentation.

