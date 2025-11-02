/**
 * Quiz Controller
 * 
 * Handles quiz CRUD operations and publishing.
 */

const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const { logEvent } = require('../utils/auditLogger');

/**
 * Get all quizzes (with filtering based on user role)
 * Students: Only see published and available quizzes
 * Admins: See all quizzes
 */
const getAllQuizzes = async (req, res) => {
  try {
    const user = req.user;

    let query = {};

    // Students only see published quizzes
    if (user.role === 'student') {
      query.status = 'published';
    }

    // Populate creator info and question count
    const quizzes = await Quiz.find(query)
      .populate('createdBy', 'name email')
      .select('-questions') // Don't populate full questions array yet
      .sort({ createdAt: -1 })
      .lean();

    // Add question count and availability status
    const quizzesWithDetails = await Promise.all(
      quizzes.map(async (quiz) => {
        const questionCount = await Question.countDocuments({ quizId: quiz._id });
        const isAvailable = checkAvailability(quiz);
        
        return {
          ...quiz,
          questionCount,
          isAvailable,
          maxScore: 0 // Will be calculated when needed
        };
      })
    );

    res.json({ quizzes: quizzesWithDetails });

  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({ error: 'Failed to get quizzes' });
  }
};

/**
 * Get single quiz by ID
 * Students: Only if published and available
 * Admins: Can see any quiz
 */
const getQuizById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const quiz = await Quiz.findById(id).populate('createdBy', 'name email');

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Students can only see published quizzes
    if (user.role === 'student' && quiz.status !== 'published') {
      return res.status(403).json({ error: 'Quiz not available' });
    }

    // Populate questions (for admins, show all; for students, maybe shuffle based on settings)
    const questions = await Question.find({ quizId: quiz._id }).lean();

    // Calculate max score
    const maxScore = questions.reduce((sum, q) => sum + (q.marks || 0), 0);

    // For students: Don't show correct answers before submitting
    // For admins: Show everything
    const questionsToReturn = user.role === 'admin' 
      ? questions 
      : questions.map(q => ({
          ...q,
          answer: undefined, // Hide answer from students
          explanation: undefined // Hide explanation until graded
        }));

    res.json({
      quiz: {
        ...quiz.toObject(),
        questions: questionsToReturn,
        maxScore,
        isAvailable: checkAvailability(quiz)
      }
    });

  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({ error: 'Failed to get quiz' });
  }
};

/**
 * Create new quiz (admin only)
 */
const createQuiz = async (req, res) => {
  try {
    const { title, description, questions, schedule, settings } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    // Create quiz
    const quiz = await Quiz.create({
      title,
      description: description || '',
      createdBy: req.user._id,
      schedule: schedule || {},
      settings: settings || {}
    });

    // Create questions if provided
    if (questions && Array.isArray(questions) && questions.length > 0) {
      const questionDocs = questions.map(q => ({
        ...q,
        quizId: quiz._id
      }));

      const createdQuestions = await Question.insertMany(questionDocs);
      quiz.questions = createdQuestions.map(q => q._id);
      await quiz.save();
    }

    // Log event
    await logEvent(req.user._id, 'quiz_created', { quizId: quiz._id });

    const populatedQuiz = await Quiz.findById(quiz._id)
      .populate('createdBy', 'name email')
      .populate('questions');

    res.status(201).json({ quiz: populatedQuiz });

  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({ error: 'Failed to create quiz' });
  }
};

/**
 * Update quiz (admin only)
 */
const updateQuiz = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, questions, schedule, settings } = req.body;

    const quiz = await Quiz.findById(id);

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Check if user created this quiz (or allow any admin)
    // For simplicity, any admin can edit any quiz
    // You can add ownership check here if needed

    // Update quiz fields
    if (title !== undefined) quiz.title = title;
    if (description !== undefined) quiz.description = description;
    if (schedule !== undefined) quiz.schedule = { ...quiz.schedule, ...schedule };
    if (settings !== undefined) quiz.settings = { ...quiz.settings, ...settings };

    // Update questions if provided
    if (questions && Array.isArray(questions)) {
      // Delete old questions
      await Question.deleteMany({ quizId: quiz._id });

      // Create new questions
      if (questions.length > 0) {
        const questionDocs = questions.map(q => ({
          ...q,
          quizId: quiz._id
        }));

        const createdQuestions = await Question.insertMany(questionDocs);
        quiz.questions = createdQuestions.map(q => q._id);
      } else {
        quiz.questions = [];
      }
    }

    await quiz.save();

    const populatedQuiz = await Quiz.findById(quiz._id)
      .populate('createdBy', 'name email')
      .populate('questions');

    res.json({ quiz: populatedQuiz });

  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({ error: 'Failed to update quiz' });
  }
};

/**
 * Delete quiz (admin only)
 */
const deleteQuiz = async (req, res) => {
  try {
    const { id } = req.params;

    const quiz = await Quiz.findById(id);

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Delete associated questions
    await Question.deleteMany({ quizId: quiz._id });

    // Delete quiz
    await Quiz.findByIdAndDelete(id);

    res.json({ message: 'Quiz deleted successfully' });

  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({ error: 'Failed to delete quiz' });
  }
};

/**
 * Publish/Unpublish quiz (admin only)
 */
const publishQuiz = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'published' or 'draft'

    if (!['published', 'draft', 'archived'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Use: published, draft, or archived' });
    }

    const quiz = await Quiz.findById(id);

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Check if quiz has questions
    if (status === 'published') {
      const questionCount = await Question.countDocuments({ quizId: quiz._id });
      if (questionCount === 0) {
        return res.status(400).json({ error: 'Cannot publish quiz without questions' });
      }
    }

    quiz.status = status;
    await quiz.save();

    // Log event
    await logEvent(req.user._id, 'quiz_published', { quizId: quiz._id, status });

    res.json({ 
      message: `Quiz ${status === 'published' ? 'published' : 'unpublished'} successfully`,
      quiz 
    });

  } catch (error) {
    console.error('Publish quiz error:', error);
    res.status(500).json({ error: 'Failed to publish quiz' });
  }
};

/**
 * Helper function to check if quiz is available
 */
const checkAvailability = (quiz) => {
  if (quiz.status !== 'published') return false;
  
  const now = new Date();
  const { startDate, endDate } = quiz.schedule || {};
  
  if (startDate && now < new Date(startDate)) return false;
  if (endDate && now > new Date(endDate)) return false;
  
  return true;
};

module.exports = {
  getAllQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  publishQuiz
};

