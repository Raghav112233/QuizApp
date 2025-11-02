/**
 * Attempt Controller
 * 
 * Handles quiz attempts: starting, answering, autosaving, submitting, and viewing results.
 */

const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const { gradeAttempt } = require('../utils/grading');
const { logEvent } = require('../utils/auditLogger');

/**
 * Start a new quiz attempt
 */
const startAttempt = async (req, res) => {
  try {
    const { id: quizId } = req.params;
    const userId = req.user._id;

    // Find quiz
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Check if quiz is available
    if (quiz.status !== 'published') {
      return res.status(403).json({ error: 'Quiz is not published' });
    }

    const now = new Date();
    const { startDate, endDate } = quiz.schedule || {};
    if (startDate && now < new Date(startDate)) {
      return res.status(403).json({ error: 'Quiz not yet available' });
    }
    if (endDate && now > new Date(endDate)) {
      return res.status(403).json({ error: 'Quiz has ended' });
    }

    // Check if user already has an in-progress attempt
    const existingAttempt = await Attempt.findOne({
      quizId,
      userId,
      finishedAt: null // In progress
    });

    if (existingAttempt) {
      // Return existing attempt
      const questions = await Question.find({ quizId });
      return res.json({
        attempt: existingAttempt,
        quiz: quiz,
        questions: questions.map(q => ({
          ...q.toObject(),
          answer: undefined // Hide correct answers
        })),
        timeRemaining: calculateTimeRemaining(existingAttempt, quiz)
      });
    }

    // Check if retakes are allowed
    if (!quiz.settings?.allowRetakes) {
      const previousAttempt = await Attempt.findOne({
        quizId,
        userId,
        finishedAt: { $ne: null } // Completed
      });

      if (previousAttempt) {
        return res.status(403).json({ error: 'Retakes not allowed for this quiz' });
      }
    }

    // Create new attempt
    const attempt = await Attempt.create({
      quizId,
      userId,
      startedAt: new Date()
    });

    // Get questions (maybe shuffle if settings allow)
    let questions = await Question.find({ quizId }).lean();
    
    if (quiz.settings?.shuffleQuestions) {
      questions = shuffleArray(questions);
    }

    // Log event
    await logEvent(userId, 'quiz_attempt_started', { quizId, attemptId: attempt._id });

    res.status(201).json({
      attempt,
      quiz: quiz,
      questions: questions.map(q => ({
        ...q,
        answer: undefined, // Hide correct answers from students
        explanation: undefined
      })),
      timeRemaining: calculateTimeRemaining(attempt, quiz)
    });

  } catch (error) {
    console.error('Start attempt error:', error);
    res.status(500).json({ error: 'Failed to start attempt' });
  }
};

/**
 * Save answer to attempt (used for autosave)
 */
const saveAnswer = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const { questionId, answer } = req.body;
    const userId = req.user._id;

    // Find attempt
    const attempt = await Attempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    // Verify ownership
    if (attempt.userId.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Check if attempt is still in progress
    if (attempt.finishedAt) {
      return res.status(400).json({ error: 'Attempt already submitted' });
    }

    // Find or create answer entry
    let answerEntry = attempt.answers.find(
      a => a.questionId.toString() === questionId.toString()
    );

    if (answerEntry) {
      // Update existing answer
      answerEntry.answer = answer;
      answerEntry.autosaved = true;
    } else {
      // Create new answer entry
      attempt.answers.push({
        questionId,
        answer,
        autosaved: true
      });
    }

    await attempt.save();

    res.json({ 
      message: 'Answer saved',
      answer: answerEntry || attempt.answers[attempt.answers.length - 1]
    });

  } catch (error) {
    console.error('Save answer error:', error);
    res.status(500).json({ error: 'Failed to save answer' });
  }
};

/**
 * Submit quiz attempt
 */
const submitAttempt = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const userId = req.user._id;

    // Find attempt
    const attempt = await Attempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    // Verify ownership
    if (attempt.userId.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Check if already submitted
    if (attempt.finishedAt) {
      return res.status(400).json({ error: 'Attempt already submitted' });
    }

    // Mark as finished
    attempt.finishedAt = new Date();
    attempt.calculateDuration();

    // Get quiz and questions for grading
    const quiz = await Quiz.findById(attempt.quizId);
    const questions = await Question.find({ quizId: attempt.quizId });

    // Grade attempt
    await gradeAttempt(attempt, questions);
    await attempt.save();

    // Log event
    await logEvent(userId, 'quiz_attempt_submitted', {
      quizId: attempt.quizId,
      attemptId: attempt._id,
      score: attempt.totalScore,
      maxScore: attempt.maxScore
    });

    // Get questions with answers (for results display)
    const questionsWithResults = questions.map(q => {
      const answerEntry = attempt.answers.find(
        a => a.questionId.toString() === q._id.toString()
      );

      return {
        ...q.toObject(),
        userAnswer: answerEntry?.answer || null,
        isCorrect: answerEntry?.isCorrect ?? null,
        score: answerEntry?.score || 0,
        feedback: answerEntry?.feedback || ''
      };
    });

    res.json({
      message: 'Attempt submitted successfully',
      attempt,
      questions: questionsWithResults,
      result: {
        totalScore: attempt.totalScore,
        maxScore: attempt.maxScore,
        percentage: attempt.maxScore > 0 
          ? ((attempt.totalScore / attempt.maxScore) * 100).toFixed(2)
          : 0,
        allGraded: attempt.graded
      }
    });

  } catch (error) {
    console.error('Submit attempt error:', error);
    res.status(500).json({ error: 'Failed to submit attempt' });
  }
};

/**
 * Get attempt by ID
 */
const getAttempt = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const userId = req.user._id;

    const attempt = await Attempt.findById(attemptId)
      .populate('quizId')
      .populate('userId', 'name email');

    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    // Verify ownership (or admin)
    if (attempt.userId._id.toString() !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Get questions
    const questions = await Question.find({ quizId: attempt.quizId._id });

    // Format questions with user answers
    const questionsWithAnswers = questions.map(q => {
      const answerEntry = attempt.answers.find(
        a => a.questionId.toString() === q._id.toString()
      );

      const questionObj = {
        ...q.toObject(),
        userAnswer: answerEntry?.answer || null,
        isCorrect: answerEntry?.isCorrect ?? null,
        score: answerEntry?.score || 0,
        feedback: answerEntry?.feedback || ''
      };

      // Show correct answer only if attempt is finished
      if (attempt.finishedAt) {
        // For students: maybe only show if settings allow
        // For now, show after submission
      } else {
        // Hide answer if attempt still in progress
        questionObj.answer = undefined;
        questionObj.explanation = undefined;
      }

      return questionObj;
    });

    res.json({
      attempt,
      questions: questionsWithAnswers,
      result: attempt.finishedAt ? {
        totalScore: attempt.totalScore,
        maxScore: attempt.maxScore,
        percentage: attempt.maxScore > 0 
          ? ((attempt.totalScore / attempt.maxScore) * 100).toFixed(2)
          : 0,
        allGraded: attempt.graded
      } : null
    });

  } catch (error) {
    console.error('Get attempt error:', error);
    res.status(500).json({ error: 'Failed to get attempt' });
  }
};

/**
 * Get all attempts for a user
 */
const getUserAttempts = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    // Users can only see their own attempts (unless admin)
    if (userId !== currentUserId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const attempts = await Attempt.find({ userId })
      .populate('quizId', 'title description')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ attempts });

  } catch (error) {
    console.error('Get user attempts error:', error);
    res.status(500).json({ error: 'Failed to get attempts' });
  }
};

/**
 * Helper: Calculate time remaining for attempt
 */
const calculateTimeRemaining = (attempt, quiz) => {
  if (!quiz.schedule?.timeLimit) {
    return null; // No time limit
  }

  const elapsed = Math.floor((new Date() - attempt.startedAt) / 1000);
  const remaining = quiz.schedule.timeLimit - elapsed;
  
  return Math.max(0, remaining); // Don't return negative
};

/**
 * Helper: Shuffle array
 */
const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

module.exports = {
  startAttempt,
  saveAnswer,
  submitAttempt,
  getAttempt,
  getUserAttempts
};

