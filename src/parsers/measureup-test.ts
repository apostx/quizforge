import { unescapeJsonHtml, cleanEscapedNewlines } from '../utils.js';
import type { ParseResult } from '../utils.js';

export default function parseMeasureUpTest(data: any): ParseResult {
  try {
    const questions = [];

    // Access path: data["https://viewer.measureup.com/test/launch"][0].componentData
    const launchData = data?.['https://viewer.measureup.com/test/launch'];
    if (!Array.isArray(launchData) || launchData.length === 0) {
      return { success: false, questions: [], error: 'MeasureUp: missing launch data' };
    }

    const componentData = launchData[0]?.props?.componentData;
    const questionsContent = componentData?.test?.questionsContent || [];

    // Answer key from the answer endpoint (regex key pattern)
    const answerKey = '/https:\\/\\/launcher\\.measureup\\.com\\/v1\\/questions\\/.*\\/answer/i';
    const answerResponses: any[] = data?.[answerKey] || [];

    // Build a map of answers by questionName for lookup
    const answerMap = new Map<string, any>();
    for (const resp of answerResponses) {
      if (resp?.answer?.questionName) {
        answerMap.set(resp.answer.questionName, resp.answer);
      }
    }

    for (const item of questionsContent) {
      const content = item.content;
      const isMultiAnswer = content?.concreteType === 'multiple-choice';
      const options: Array<{ response: string; hint: string }> = [];
      const correctIndices: number[] = [];

      // Keep raw HTML for MeasureUp (app renders via HtmlContent)
      // Unescape JSON-escaped quotes and convert raw newlines to <br> for proper HTML rendering
      let question = unescapeJsonHtml(content?.stem || '').replace(/\n/g, '<br>');

      // Append exhibit images to question text
      const exhibits = content?.exhibits || [];
      for (const exhibit of exhibits) {
        if (exhibit.id) {
          const url = `https://launcher.measureup.com/v1/resources/${exhibit.id}/content`;
          const alt = (exhibit.altText || '').replace(/"/g, '&quot;');
          question += `<br/><img src="${url}" alt="${alt}" />`;
        }
      }

      const choices = content?.choices || [];
      const answerData = answerMap.get(item.id);
      const explanation = unescapeJsonHtml(answerData?.explanation || '');
      const correctChoiceIds: string[] = answerData?.selectedChoiceIds || [];

      choices.forEach((choice: any, idx: number) => {
        options.push({
          response: unescapeJsonHtml(choice.text || '').replace(/\n/g, '<br>'),
          hint: cleanEscapedNewlines(choice.explanation || '')
        });

        if (correctChoiceIds.includes(choice.id)) {
          correctIndices.push(idx + 1);
        }
      });

      const hasAnswerData = correctIndices.length > 0;
      const correctIndicesStr = hasAnswerData
        ? (isMultiAnswer ? `[${correctIndices.join(',')}]` : String(correctIndices[0]))
        : '';

      questions.push({
        question,
        note: cleanEscapedNewlines(explanation),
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
      error: `MeasureUp test parser error: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}
