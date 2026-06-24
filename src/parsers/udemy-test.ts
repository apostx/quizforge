import { stripHtml, cleanEscapedNewlines } from '../utils.js';
import type { ParseResult } from '../utils.js';

export default function parseUdemyTest(data: any): ParseResult {
  try {
    const questions = [];
    const results = data?.results || [];

    for (const result of results) {
      const question = stripHtml(result.prompt?.question || '');
      const note = cleanEscapedNewlines(result.prompt?.explanation || '');
      const options: Array<{ response: string; hint: string }> = [];
      const correctIndices: number[] = [];

      const answers = result.prompt?.answers || [];
      answers.forEach((ans: string) => {
        options.push({
          response: stripHtml(ans),
          hint: ''
        });
      });

      // Parse correct_response which contains letter indices (a, b, c, d, ...)
      const correctResponse = result.correct_response || [];
      correctResponse.forEach((resp: string) => {
        const charCode = resp.charCodeAt(0);
        const numIndex = charCode - 'a'.charCodeAt(0) + 1; // Convert 'a' -> 1, 'b' -> 2, etc
        correctIndices.push(numIndex);
      });

      const isMultiAnswer = (result.assessment_type === 'multi-select');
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
      error: `Udemy test parser error: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}
