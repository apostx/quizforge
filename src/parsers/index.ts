import type { ParseResult } from '../utils.js';

import parseAwsTest from './aws-test.js';
import parseDojoTest from './dojo-test.js';
import parseMeasureUpTest from './measureup-test.js';
import parsePacktTest from './packt-test.js';
import parseUdemyTest from './udemy-test.js';
import parseUdemyQuiz from './udemy-quiz.js';

export type Parser = (data: any) => ParseResult;

// Registry keyed by `${source}_${type}`, where source/type come from the
// filename pattern `{source}_{quiz|test}_{index}.(json|html)`.
// Add a new source by dropping a parser in ./parsers and registering it here.
export const parsers: Record<string, Parser> = {
  // "test" exports
  aws_test: parseAwsTest,
  dojo_test: parseDojoTest,
  measureup_test: parseMeasureUpTest,
  packt_test: parsePacktTest,
  udemy_test: parseUdemyTest,

  // "quiz" exports. For aws/dojo/measureup/packt the export shape is identical
  // to the "test" variant, so they reuse the same parser. Only Udemy ships a
  // different shape for quizzes, so it has its own parser.
  aws_quiz: parseAwsTest,
  dojo_quiz: parseDojoTest,
  measureup_quiz: parseMeasureUpTest,
  packt_quiz: parsePacktTest,
  udemy_quiz: parseUdemyQuiz,
};

export function getParser(source: string, type: string): Parser | null {
  return parsers[`${source}_${type}`] || null;
}
