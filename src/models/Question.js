/**
 * Question Model
 * 
 * Represents a single question within a quiz.
 * 
 * Question Types:
 * - 'single': Multiple choice, single correct answer
 * - 'multi': Multiple choice, multiple correct answers
 * - 'short': Short text answer (manual grading)
 * - 'numeric': Numeric answer (auto-graded with tolerance)
 * 
 * Fields:
 * - quizId: Reference to parent Quiz
 * - type: Question type (single, multi, short, numeric)
 * - text: Question text
 * - options: Array of options (for MCQ types)
 * - answer: Correct answer(s)
 * - marks: Points awarded for correct answer
 * - negativeMarks: Points deducted for wrong answer
 * - explanation: Explanation shown after grading
 */

const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['single', 'multi', 'short', 'numeric'],
    required: [true, 'Question type is required']
  },
  text: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  options: {
    type: [{
      id: String, // Unique identifier for the option (e.g., 'A', 'B', '1', '2')
      text: String // Option text
    }],
    required: function() {
      // Options required only for single and multi type questions
      return ['single', 'multi'].includes(this.type);
    },
    validate: {
      validator: function(options) {
        if (['single', 'multi'].includes(this.type)) {
          return options && options.length >= 2;
        }
        return true;
      },
      message: 'At least 2 options required for MCQ questions'
    }
  },
  answer: {
    // For 'single': string (option id)
    // For 'multi': array of strings (option ids)
    // For 'short': string (reference answer for manual grading)
    // For 'numeric': number
    type: mongoose.Schema.Types.Mixed,
    required: [true, 'Answer is required']
  },
  marks: {
    type: Number,
    required: true,
    default: 1,
    min: 0
  },
  negativeMarks: {
    type: Number,
    default: 0,
    min: 0
  },
  // For numeric questions, allow tolerance
  numericTolerance: {
    type: Number,
    default: 0,
    // Only relevant for numeric type
  },
  explanation: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

// Index for faster quiz-based queries
questionSchema.index({ quizId: 1, createdAt: 1 });

module.exports = mongoose.model('Question', questionSchema);

