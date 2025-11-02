/**
 * Quiz Model
 * 
 * Represents a quiz with questions, settings, and scheduling.
 * 
 * Fields:
 * - title: Quiz title
 * - description: Quiz description/instructions
 * - createdBy: Reference to User (admin who created it)
 * - questions: Array of Question references
 * - status: 'draft', 'published', 'archived'
 * - schedule: Availability settings
 * - settings: Additional quiz settings (timer, auto-grade, etc.)
 */

const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  startDate: {
    type: Date,
    default: null // null means available immediately
  },
  endDate: {
    type: Date,
    default: null // null means no end date
  },
  timeLimit: {
    type: Number, // in seconds
    default: null // null means no time limit
  }
}, { _id: false });

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Quiz title is required'],
    trim: true,
    minlength: [3, 'Title must be at least 3 characters']
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  questions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question'
  }],
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  schedule: {
    type: scheduleSchema,
    default: () => ({})
  },
  settings: {
    allowRetakes: {
      type: Boolean,
      default: false
    },
    showResultsImmediately: {
      type: Boolean,
      default: true
    },
    shuffleQuestions: {
      type: Boolean,
      default: false
    },
    shuffleOptions: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Indexes for faster queries
quizSchema.index({ createdBy: 1 });
quizSchema.index({ status: 1 });
quizSchema.index({ 'schedule.startDate': 1 });
quizSchema.index({ 'schedule.endDate': 1 });

/**
 * Check if quiz is currently available
 * @returns {boolean}
 */
quizSchema.methods.isAvailable = function() {
  if (this.status !== 'published') return false;
  
  const now = new Date();
  const { startDate, endDate } = this.schedule;
  
  if (startDate && now < startDate) return false;
  if (endDate && now > endDate) return false;
  
  return true;
};

module.exports = mongoose.model('Quiz', quizSchema);

