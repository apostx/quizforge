import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { questionsToTSV } from './utils.js';
import { getParser } from './parsers/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Input directory: first CLI arg, or ../questions by default.
// Try the bundled examples with:  npm run convert:samples
const inputArg = process.argv[2];
const INPUT_DIR = path.resolve(inputArg ?? path.join(__dirname, '..', 'questions'));

function processSourceFile(filePath: string): { success: boolean; message: string } {
  try {
    const filename = path.basename(filePath);
    const dir = path.dirname(filePath);
    const ext = path.extname(filename);

    if (ext !== '.json' && ext !== '.html') {
      return { success: false, message: `Skipped: not a JSON or HTML file` };
    }

    // Detect source type: {source}_(quiz|test)_{index}.(json|html)
    const sourceMatch = filename.match(/^(.+?)_(quiz|test)_\d+\.(json|html)$/i);
    if (!sourceMatch) {
      return { success: false, message: `Skipped: doesn't match pattern {source}_(quiz|test)_{index}.(json|html)` };
    }

    const source = sourceMatch[1].toLowerCase();
    const type = sourceMatch[2].toLowerCase();

    const parser = getParser(source, type);
    if (!parser) {
      return { success: false, message: `No parser registered for source: ${source}, type: ${type}` };
    }

    let data: any;

    if (ext === '.html') {
      // Dojo-style: HTML holds the questions, the companion JSON holds the answers
      const htmlContent = fs.readFileSync(filePath, 'utf-8');
      const jsonPath = filePath.replace(/\.html$/, '.json');
      let answers = {};
      if (fs.existsSync(jsonPath)) {
        answers = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
      }
      data = { html: htmlContent, answers };
    } else {
      data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }

    const parseResult = parser(data);
    if (!parseResult.success) {
      return { success: false, message: parseResult.error || 'Unknown parse error' };
    }

    if (parseResult.questions.length === 0) {
      return { success: false, message: 'No questions extracted' };
    }

    const tsvContent = questionsToTSV(parseResult.questions);

    // Write TSV next to the source, with LF line endings
    const tsvFilePath = path.join(dir, filename.replace(/\.(json|html)$/, '.tsv'));
    fs.writeFileSync(tsvFilePath, tsvContent, { encoding: 'utf-8' });

    return {
      success: true,
      message: `✓ Converted (${parseResult.questions.length} questions) → ${path.relative(INPUT_DIR, tsvFilePath)}`
    };
  } catch (error) {
    return {
      success: false,
      message: `Error: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}

function walkDirectory(dir: string, callback: (filePath: string) => void): void {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walkDirectory(fullPath, callback);
    } else if (entry.isFile()) {
      callback(fullPath);
    }
  }
}

function main(): void {
  console.log(`🚀 Converting JSON/HTML → TSV from: ${INPUT_DIR}\n`);

  if (!fs.existsSync(INPUT_DIR)) {
    console.error(`❌ Input directory not found: ${INPUT_DIR}`);
    process.exit(1);
  }

  let totalFiles = 0;
  let successCount = 0;
  let failureCount = 0;
  const errors: Array<{ file: string; message: string }> = [];

  walkDirectory(INPUT_DIR, (filePath: string) => {
    if (filePath.endsWith('.json') || filePath.endsWith('.html')) {
      // Skip .json files that have a companion .html (they're answer data, not source files)
      if (filePath.endsWith('.json') && fs.existsSync(filePath.replace(/\.json$/, '.html'))) {
        return;
      }
      totalFiles++;
      const result = processSourceFile(filePath);
      console.log(result.message);

      if (result.success) {
        successCount++;
      } else {
        failureCount++;
        errors.push({
          file: path.relative(INPUT_DIR, filePath),
          message: result.message
        });
      }
    }
  });

  console.log('\n' + '='.repeat(60));
  console.log(`📊 Summary:`);
  console.log(`   Total files processed: ${totalFiles}`);
  console.log(`   ✓ Successful: ${successCount}`);
  console.log(`   ✗ Failed: ${failureCount}`);

  if (errors.length > 0) {
    console.log('\n⚠️  Errors encountered:');
    errors.forEach(err => {
      console.log(`   • ${err.file}: ${err.message}`);
    });
  }

  console.log('='.repeat(60));
  process.exit(failureCount > 0 ? 1 : 0);
}

main();
