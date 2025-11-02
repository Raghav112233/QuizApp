/**
 * Admin Controller
 * 
 * Handles admin-only operations: analytics, reports, CSV exports.
 */

const Quiz = require('../models/Quiz');
const Attempt = require('../models/Attempt');
const User = require('../models/User');
const Question = require('../models/Question');

/**
 * Get statistics for a specific quiz
 */
const getQuizStats = async (req, res) => {
  try {
    const { id: quizId } = req.params;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Get all attempts for this quiz
    const attempts = await Attempt.find({ quizId, finishedAt: { $ne: null } })
      .populate('userId', 'name email')
      .lean();

    // Get questions to calculate max score
    const questions = await Question.find({ quizId });
    const maxScore = questions.reduce((sum, q) => sum + (q.marks || 0), 0);

    // Calculate statistics
    const totalAttempts = attempts.length;
    const avgScore = totalAttempts > 0
      ? attempts.reduce((sum, a) => sum + (a.totalScore || 0), 0) / totalAttempts
      : 0;
    
    const avgPercentage = maxScore > 0 ? (avgScore / maxScore) * 100 : 0;

    // Score distribution
    const scoreDistribution = {
      excellent: attempts.filter(a => {
        const percent = maxScore > 0 ? (a.totalScore / maxScore) * 100 : 0;
        return percent >= 90;
      }).length,
      good: attempts.filter(a => {
        const percent = maxScore > 0 ? (a.totalScore / maxScore) * 100 : 0;
        return percent >= 70 && percent < 90;
      }).length,
      average: attempts.filter(a => {
        const percent = maxScore > 0 ? (a.totalScore / maxScore) * 100 : 0;
        return percent >= 50 && percent < 70;
      }).length,
      poor: attempts.filter(a => {
        const percent = maxScore > 0 ? (a.totalScore / maxScore) * 100 : 0;
        return percent < 50;
      }).length
    };

    // Question-level statistics
    const questionStats = questions.map(question => {
      const questionAttempts = attempts.filter(a =>
        a.answers.some(ans => ans.questionId.toString() === question._id.toString())
      );

      const correctCount = questionAttempts.filter(a => {
        const ans = a.answers.find(
          ans => ans.questionId.toString() === question._id.toString()
        );
        return ans && ans.isCorrect === true;
      }).length;

      const accuracy = questionAttempts.length > 0
        ? (correctCount / questionAttempts.length) * 100
        : 0;

      return {
        questionId: question._id,
        questionText: question.text.substring(0, 100), // First 100 chars
        type: question.type,
        marks: question.marks,
        totalAttempts: questionAttempts.length,
        correctCount,
        accuracy: accuracy.toFixed(2)
      };
    });

    res.json({
      quiz: {
        id: quiz._id,
        title: quiz.title,
        maxScore
      },
      statistics: {
        totalAttempts,
        maxScore,
        averageScore: avgScore.toFixed(2),
        averagePercentage: avgPercentage.toFixed(2),
        scoreDistribution,
        questionStats
      },
      recentAttempts: attempts.slice(0, 10).map(a => ({
        attemptId: a._id,
        userId: a.userId._id,
        userName: a.userId.name,
        userEmail: a.userId.email,
        score: a.totalScore,
        percentage: maxScore > 0 ? ((a.totalScore / maxScore) * 100).toFixed(2) : 0,
        submittedAt: a.finishedAt
      }))
    });

  } catch (error) {
    console.error('Get quiz stats error:', error);
    res.status(500).json({ error: 'Failed to get quiz statistics' });
  }
};

/**
 * Export quiz attempts as CSV
 */
const exportQuizCSV = async (req, res) => {
  try {
    const { id: quizId } = req.params;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Get all completed attempts
    const attempts = await Attempt.find({ quizId, finishedAt: { $ne: null } })
      .populate('userId', 'name email')
      .populate('quizId', 'title')
      .lean();

    // Get max score
    const questions = await Question.find({ quizId });
    const maxScore = questions.reduce((sum, q) => sum + (q.marks || 0), 0);

    // Build CSV
    const headers = [
      'attemptId',
      'userId',
      'userEmail',
      'userName',
      'quizId',
      'quizTitle',
      'totalScore',
      'maxScore',
      'percent',
      'startedAt',
      'finishedAt',
      'durationSeconds'
    ];

    const rows = attempts.map(attempt => {
      const percent = maxScore > 0
        ? ((attempt.totalScore || 0) / maxScore * 100).toFixed(2)
        : '0.00';

      return [
        attempt._id,
        attempt.userId._id,
        attempt.userId.email,
        attempt.userId.name,
        quizId,
        quiz.title,
        attempt.totalScore || 0,
        maxScore,
        percent,
        attempt.startedAt.toISOString(),
        attempt.finishedAt.toISOString(),
        attempt.durationSeconds || 0
      ];
    });

    // Format CSV (escape commas and quotes)
    const escapeCSV = (value) => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csvLines = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ];

    const csvContent = csvLines.join('\n');

    // Set response headers for CSV download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="quiz-${quizId}-export-${Date.now()}.csv"`);
    
    res.send(csvContent);

  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ error: 'Failed to export CSV' });
  }
};

/**
 * Get per-student reports
 */
const getStudentReports = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get all attempts for this student
    const attempts = await Attempt.find({ userId, finishedAt: { $ne: null } })
      .populate('quizId', 'title description')
      .sort({ finishedAt: -1 })
      .lean();

    // Calculate per-quiz statistics
    const quizReports = attempts.reduce((acc, attempt) => {
      const quizId = attempt.quizId._id.toString();
      
      if (!acc[quizId]) {
        acc[quizId] = {
          quizId: attempt.quizId._id,
          quizTitle: attempt.quizId.title,
          attempts: [],
          bestScore: 0,
          averageScore: 0,
          totalAttempts: 0
        };
      }

      acc[quizId].attempts.push({
        attemptId: attempt._id,
        score: attempt.totalScore,
        maxScore: attempt.maxScore,
        percentage: attempt.maxScore > 0
          ? ((attempt.totalScore / attempt.maxScore) * 100).toFixed(2)
          : 0,
        submittedAt: attempt.finishedAt
      });

      acc[quizId].bestScore = Math.max(acc[quizId].bestScore, attempt.totalScore || 0);
      acc[quizId].totalAttempts += 1;

      return acc;
    }, {});

    // Calculate averages
    Object.values(quizReports).forEach(report => {
      const total = report.attempts.reduce((sum, a) => sum + parseFloat(a.score || 0), 0);
      report.averageScore = report.totalAttempts > 0
        ? (total / report.totalAttempts).toFixed(2)
        : 0;
    });

    res.json({
      student: {
        id: user._id,
        name: user.name,
        email: user.email
      },
      reports: Object.values(quizReports)
    });

  } catch (error) {
    console.error('Get student reports error:', error);
    res.status(500).json({ error: 'Failed to get student reports' });
  }
};

module.exports = {
  getQuizStats,
  exportQuizCSV,
  getStudentReports
};

