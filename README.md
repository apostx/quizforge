# QuizForge

Convert quiz / exam question **exports** (JSON or HTML) from various sources into a
single **normalized TSV** that you can paste straight into a **Google Sheet** — ready to
be consumed by a spreadsheet-driven quiz app.

```
source export (JSON / HTML)  ──►  QuizForge  ──►  normalized .tsv  ──►  paste into Google Sheet  ──►  quiz app
```

---

## Why TSV (and why the quoting matters)

The output is tab-separated so it can be **pasted directly into Google Sheets** (each tab
becomes a column). One sharp edge: Google Sheets' paste parser treats a field that
**starts with a `"`** as a CSV-quoted field. If such a field has an unmatched quote, Sheets
swallows the tab delimiter and merges it with the next column — silently corrupting the row.

QuizForge guards against this in [`questionsToTSV`](src/utils.ts): any field starting with
`"` is wrapped in quotes with its internal quotes doubled (`"` → `""`), the standard
CSV escaping that Sheets un-escapes cleanly on paste. Content is preserved exactly.

## TSV format (the contract)

One row per question. Columns:

| Column | Meaning |
| ------ | ------- |
| 1 | `question` (plain text) |
| 2 | `note` / explanation (may be empty; HTML allowed for sources that keep it) |
| 3 | `correctIndices` — `2` for single-answer, `[2,4]` for multi-answer (1-based) |
| 4, 5 | option 1 `response`, option 1 `hint` |
| 6, 7 | option 2 `response`, option 2 `hint` |
| … | repeat response/hint pairs for each option |

`hint` cells are often empty; trailing empty cells are fine.

## Usage

```bash
npm install

# Convert the bundled synthetic examples (writes .tsv next to each sample)
npm run convert:samples

# Convert your own export files (defaults to ./questions if no path given)
npm run convert -- path/to/your/questions
```

A `.tsv` is written next to each source file. Then open the `.tsv`, copy its rows, and
paste them into your Google Sheet.

## Supported sources & file naming

Source files must be named `{source}_{quiz|test}_{index}.{json|html}` —
e.g. `udemy_test_01.json`, `dojo_test_03.html`. The `{source}_{type}` part selects the
parser from the registry in [`src/parsers/index.ts`](src/parsers/index.ts).

Bundled parsers (see `samples/` for the exact input shape each expects):

| Source | File(s) | Input shape (summary) |
| ------ | ------- | --------------------- |
| `aws_test` | `*.json` | top-level array of `{ question_content, answer_choices:[{choice_content, solution_content, correct}] }` |
| `udemy_test` | `*.json` | `{ results:[{ prompt:{question, explanation, answers:[]}, correct_response:["a"], assessment_type }] }` |
| `measureup_test` | `*.json` | URL-keyed structure: `questionsContent` for stems/choices + a regex-keyed answer array matched by question id |
| `packt_test` | `*.json` | `{ data:{ questions: {unAttempted|correct|inCorrect|skipped:[]} \| [] } }`, each with `question:{content, solution, user_answers:[{content, rationale, correct}]}` |
| `dojo_test` | `*.html` + `*.json` | **two files**: questions in the `wpProQuiz` HTML, answers/explanations in the companion JSON keyed by `question_pro_id` |
| `udemy_quiz` | `*.json` | `{ data:{ quizItemSearch:{ items:[{text, explanation, options:[{id,text,explanation}], correctOption:{id}}] } } }` |

**Quiz vs. test types.** The `{type}` token in the filename (`quiz` or `test`) selects the
parser. For `aws`, `dojo`, `measureup`, and `packt` the export shape is the **same** in both
modes, so `*_quiz` files reuse the corresponding `*_test` parser (see the registry in
[`src/parsers/index.ts`](src/parsers/index.ts)). Only **Udemy** ships a different shape for
quizzes, so `udemy_quiz` has its own parser. The `samples/` folder therefore only adds a
distinct `udemy_quiz` example; the other `*_quiz` inputs look just like their `*_test` rows.

### The two-file case (`dojo_test`)

`dojo_test` reads a pair: `dojo_test_01.html` (questions) **and** `dojo_test_01.json`
(answers). The converter picks up the `.html`, finds the companion `.json` automatically,
and skips the `.json` on its own. Keep both files side by side with the same base name.

### Adding a new source

1. Add `src/parsers/<source>-<type>.ts` exporting a `default function (data) => ParseResult`.
2. Register it in [`src/parsers/index.ts`](src/parsers/index.ts) under the `${source}_${type}` key.
3. Drop a synthetic example in `samples/` named to match.

Each parser returns `NormalizedQuestion[]`; [`src/utils.ts`](src/utils.ts) handles TSV
serialization and the helper text cleaners (`stripHtml`, `cleanEscapedNewlines`,
`unescapeJsonHtml`).

## Samples

The files in [`samples/`](samples/) are **synthetic** (made-up content) that only mirror
the *structure* each parser expects. Use them to learn the input formats and as smoke-test
fixtures.

## ⚠️ Content & licensing

QuizForge is a format converter only — it ships **no** real third-party question content.
Exam-prep questions from commercial providers are copyrighted. Only run this on content you
are licensed to access, and **do not redistribute** copyrighted material (e.g. by publishing
a populated Google Sheet). Keep your real export files private — `questions/` is git-ignored
for that reason.

## License

MIT
