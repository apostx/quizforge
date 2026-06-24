import { stripHtml } from '../utils.js';
import type { ParseResult } from '../utils.js';

export default function parseUdemyQuiz(data: any): ParseResult {
  try {
    const questions = [];
    const items = data?.data?.quizItemSearch?.items || [];

    for (const item of items) {
      const question = stripHtml(item.text || '');
      const note = item.explanation || '';
      const options: Array<{ response: string; hint: string }> = [];
      let correctIndex = 1;

      const itemOptions = item.options || [];
      itemOptions.forEach((opt: any, idx: number) => {
        options.push({
          response: stripHtml(opt.text || ''),
          hint: opt.explanation || ''
        });

        // Find correct option by matching with correctOption object
        if (item.correctOption && opt.id === item.correctOption.id) {
          correctIndex = idx + 1; // 1-based index
        }
      });

      questions.push({
        question,
        note,
        options,
        correctIndices: String(correctIndex),
        isMultiAnswer: false
      });
    }

    return { success: true, questions };
  } catch (error) {
    return {
      success: false,
      questions: [],
      error: `Udemy quiz parser error: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}
