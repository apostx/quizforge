import { stripHtml, cleanEscapedNewlines } from '../utils.js';
import type { ParseResult } from '../utils.js';

export default function parsePacktTest(data: any): ParseResult {
  try {
    const questions = [];

    // Handle both old and new Packt formats
    // Old format: data.data.questions (array)
    // New format: data.data.questions.unAttempted, .correct, .inCorrect, .skipped (grouped by status)
    let rawQuestions: any[] = [];

    if (data?.data?.questions) {
      const questionsData = data.data.questions;

      // New format: questions grouped by attempt status
      if (questionsData.unAttempted || questionsData.correct || questionsData.inCorrect || questionsData.skipped) {
        rawQuestions = [
          ...(questionsData.unAttempted || []),
          ...(questionsData.correct || []),
          ...(questionsData.inCorrect || []),
          ...(questionsData.skipped || [])
        ];
      } else if (Array.isArray(questionsData)) {
        // Old format: questions as array
        rawQuestions = questionsData;
      }
    }

    for (const item of rawQuestions) {
      const q = item.question || item; // Handle both wrapped and unwrapped formats
      const question = stripHtml(q.content || '');
      const note = cleanEscapedNewlines(q.solution || '');
      const options: Array<{ response: string; hint: string }> = [];
      const correctIndices: number[] = [];

      const userAnswers = q.user_answers || [];
      userAnswers.forEach((answer: any, idx: number) => {
        options.push({
          response: stripHtml(answer.content || ''),
          hint: answer.rationale || ''
        });

        if (answer.correct === true) {
          correctIndices.push(idx + 1); // 1-based index
        }
      });

      // Fallback: if no correct answer found, default to first
      if (correctIndices.length === 0) {
        correctIndices.push(1);
      }

      const isMultiAnswer = correctIndices.length > 1;
      const correctIndicesStr = isMultiAnswer
        ? `[${correctIndices.join(',')}]`
        : String(correctIndices[0] || 1);

      questions.push({
        question,
        note,
        options,
        correctIndices: correctIndicesStr,
        isMultiAnswer
      });
    }

    return { success: true, questions };
  } catch (error) {
    return {
      success: false,
      questions: [],
      error: `Packt test parser error: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}
