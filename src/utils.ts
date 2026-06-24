export interface NormalizedQuestion {
  question: string;
  note: string;
  options: Array<{ response: string; hint: string }>;
  correctIndices: string;
  isMultiAnswer: boolean;
}

export interface ParseResult {
  success: boolean;
  questions: NormalizedQuestion[];
  error?: string;
}

export function unescapeJsonHtml(text: string): string {
  // Some sources contain escaped quotes in HTML attributes (\" after JSON.parse)
  // Convert them to proper quotes for valid HTML rendering
  return text.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

export function stripHtml(html: string): string {
  // Remove HTML tags but keep the text content
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\\n/g, ' ') // Convert escaped newlines to space
    .replace(/\n/g, ' ') // Convert actual newlines to space
    .replace(/\r/g, '') // Remove carriage returns
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .trim();
}

export function cleanEscapedNewlines(text: string): string {
  // Remove escaped newlines and collapse multiple spaces
  return text
    .replace(/\\n\\n/g, ' ') // Remove escaped double newlines first
    .replace(/\\n/g, ' ') // Remove escaped single newlines
    .replace(/\n\n/g, ' ') // Remove actual double newlines
    .replace(/\n/g, ' ') // Remove actual single newlines
    .replace(/\r/g, '') // Remove carriage returns
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .trim();
}

export function questionsToTSV(questions: NormalizedQuestion[]): string {
  const rows: string[] = [];

  for (const q of questions) {
    const cells: string[] = [
      q.question,
      q.note,
      q.correctIndices
    ];

    // Add option pairs (response, hint)
    for (const opt of q.options) {
      cells.push(opt.response);
      cells.push(opt.hint);
    }

    // Escape tabs and newlines in cells, then CSV-quote any field that starts
    // with a double-quote. Google Sheets' paste parser treats a field starting
    // with `"` as a quoted field; an unmatched quote then swallows the tab
    // delimiter and merges the field with the next column. Wrapping such fields
    // (and doubling their internal quotes) makes Sheets un-escape them cleanly.
    const escapedCells = cells.map(cell => {
      const escaped = cell.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\r?\n/g, '\\n');
      return escaped.startsWith('"')
        ? `"${escaped.replace(/"/g, '""')}"`
        : escaped;
    });

    rows.push(escapedCells.join('\t'));
  }

  // Join with LF line endings
  return rows.join('\n');
}
