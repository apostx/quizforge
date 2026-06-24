import { stripHtml, cleanEscapedNewlines } from '../utils.js';
import type { ParseResult } from '../utils.js';

interface DojoData {
  html: string;
  answers: Record<string, any>;
}

export default function parseDojoTest(data: DojoData): ParseResult {
  try {
    const { html, answers } = data;
    const questions = [];

    // Match each question block: <li class="wpProQuiz_listItem" ... > ... </li>
    const listItemRegex = /<li\s+class="wpProQuiz_listItem"[^>]*data-type="(single|multiple)"[^>]*data-question-meta="([^"]*)"[^>]*>([\s\S]*?)(?=<li\s+class="wpProQuiz_listItem"|<\/ol>)/g;

    let match;
    while ((match = listItemRegex.exec(html)) !== null) {
      const dataType = match[1]; // "single" or "multiple"
      const metaEscaped = match[2];
      const block = match[3];

      // Extract question_pro_id from meta JSON
      const metaJson = metaEscaped
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
      const meta = JSON.parse(metaJson);
      const questionProId = String(meta.question_pro_id);

      // Extract question text from wpProQuiz_question_text div
      const questionTextMatch = block.match(/<div\s+class="wpProQuiz_question_text"[^>]*>([\s\S]*?)<\/div>/);
      const questionHtml = questionTextMatch ? questionTextMatch[1].trim() : '';
      const question = stripHtml(questionHtml);

      // Extract options from wpProQuiz_questionListItem labels
      const optionRegex = /<li\s+class="wpProQuiz_questionListItem"[^>]*>[\s\S]*?<label>\s*<input[^>]*>\s*([\s\S]*?)\s*<\/label>/g;
      const options: Array<{ response: string; hint: string }> = [];
      let optMatch;
      while ((optMatch = optionRegex.exec(block)) !== null) {
        const responseHtml = optMatch[1].trim();
        options.push({
          response: stripHtml(responseHtml),
          hint: ''
        });
      }

      // Look up answer data from JSON
      const correctIndices: number[] = [];
      let note = '';

      const answerData = answers[questionProId];
      if (answerData?.e) {
        const correctArray: number[] = answerData.e.c || [];
        correctArray.forEach((val: number, idx: number) => {
          if (val === 1) {
            correctIndices.push(idx + 1); // 1-based
          }
        });

        if (answerData.e.AnswerMessage) {
          note = cleanEscapedNewlines(answerData.e.AnswerMessage);
        }
      }

      if (correctIndices.length === 0) {
        correctIndices.push(1);
      }

      const isMultiAnswer = dataType === 'multiple';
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
      error: `Dojo test parser error: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}
