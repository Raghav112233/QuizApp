/**
 * Grading Utility
 * 
 * Functions to automatically grade quiz answers.
 * 
 * Auto-grading supported for:
 * - Single choice (MCQ)
 * - Multiple choice
 * - Numeric (with tolerance)
 * 
 * Short answers require manual grading.
 */

/**
 * Grade a single question
 * @param {object} question - Question document
 * @param {any} userAnswer - User's answer
 * @returns {object} - { isCorrect: boolean, score: number }
 */
const gradeQuestion = (question, userAnswer) => {
  let isCorrect = false;
  let score = 0;

  switch (question.type) {
    case 'single':
      // Single choice: compare strings
      isCorrect = String(userAnswer || '').trim() === String(question.answer || '').trim();
      score = isCorrect ? question.marks : (question.negativeMarks || 0);
      break;

    case 'multi':
      // Multiple choice: compare arrays (order doesn't matter)
      const userArray = Array.isArray(userAnswer) ? userAnswer.map(String).sort() : [];
      const correctArray = Array.isArray(question.answer) 
        ? question.answer.map(String).sort() 
        : [];
      
      // Check if arrays have same length and same elements
      isCorrect = userArray.length === correctArray.length &&
        userArray.every((val, idx) => val === correctArray[idx]);
      
      score = isCorrect ? question.marks : (question.negativeMarks || 0);
      break;

    case 'numeric':
      // Numeric: compare with tolerance
      const userNum = parseFloat(userAnswer);
      const correctNum = parseFloat(question.answer);
      const tolerance = question.numericTolerance || 0;

      if (!isNaN(userNum) && !isNaN(correctNum)) {
        isCorrect = Math.abs(userNum - correctNum) <= tolerance;
        score = isCorrect ? question.marks : (question.negativeMarks || 0);
      } else {
        // Invalid numeric answer
        isCorrect = false;
        score = question.negativeMarks || 0;
      }
      break;

    case 'short':
      // Short answer: cannot auto-grade, requires manual grading
      isCorrect = null; // null means not graded yet
      score = 0;
      break;

    default:
      isCorrect = false;
      score = 0;
  }

  return { isCorrect, score };
};

/**
 * Grade an entire attempt
 * @param {object} attempt - Attempt document
 * @param {array} questions - Array of question documents
 * @returns {object} - Updated attempt with scores
 */
const gradeAttempt = async (attempt, questions) => {
  let totalScore = 0;
  let maxScore = 0;
  let allGraded = true;

  // Create map of questions for quick lookup
  const questionMap = new Map();
  questions.forEach(q => questionMap.set(q._id.toString(), q));

  // Grade each answer
  const gradedAnswers = attempt.answers.map(answerDoc => {
    const question = questionMap.get(answerDoc.questionId.toString());
    
    if (!question) {
      return answerDoc; // Question not found, skip
    }

    maxScore += question.marks || 0;

    // Skip if already manually graded
    if (answerDoc.gradedBy && answerDoc.gradedBy !== null) {
      totalScore += answerDoc.score || 0;
      if (answerDoc.isCorrect === null) {
        allGraded = false;
      }
      return answerDoc;
    }

    // Auto-grade if possible
    if (question.type !== 'short') {
      const { isCorrect, score } = gradeQuestion(question, answerDoc.answer);
      
      answerDoc.isCorrect = isCorrect;
      answerDoc.score = score;
      answerDoc.gradedAt = new Date();
      totalScore += score;
    } else {
      // Short answer needs manual grading
      allGraded = false;
      answerDoc.isCorrect = null;
      answerDoc.score = 0;
    }

    return answerDoc;
  });

  attempt.answers = gradedAnswers;
  attempt.totalScore = totalScore;
  attempt.maxScore = maxScore;
  attempt.graded = allGraded;

  return attempt;
};

module.exports = {
  gradeQuestion,
  gradeAttempt
};

