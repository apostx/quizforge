import { stripHtml, cleanEscapedNewlines } from '../utils.js';
import type { ParseResult } from '../utils.js';

export default function parseAwsTest(data: any): ParseResult {
  try {
    const questions = [];
    const items = Array.isArray(data) ? data : [];

    for (const item of items) {
      const question = stripHtml(item.question_content || '');
      const note = ''; // AWS format doesn't have a separate explanation field
      const options: Array<{ response: string; hint: string }> = [];
      const correctIndices: number[] = [];

      const answerChoices = item.answer_choices || [];
      answerChoices.forEach((choice: any, idx: number) => {
        options.push({
          response: stripHtml(choice.choice_content || ''),
          hint: cleanEscapedNewlines(choice.solution_content || '')
        });

        if (choice.correct === true) {
          correctIndices.push(idx + 1); // 1-based index
        }
      });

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
      error: `AWS test parser error: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}
