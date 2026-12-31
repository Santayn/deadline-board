// Переводит отчёт SAST в формат Code Quality: этот виджет в MR доступен на бесплатном тарифе GitLab.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { hasCritical, toCodeQuality } from './lib/sast.js';

const [input = 'gl-sast-report.json', output = 'sast-code-quality.json'] = process.argv.slice(2);

if (!existsSync(input)) {
  // Пустой отчёт выглядел бы как «уязвимостей нет», хотя анализ не выполнялся.
  console.error(`Файл ${input} не найден: анализатор SAST не отработал`);
  process.exit(1);
}

const report = JSON.parse(readFileSync(input, 'utf8'));
const issues = toCodeQuality(report);
writeFileSync(output, JSON.stringify(issues, null, 2));

console.log(`Найдено замечаний: ${issues.length}`);
for (const { severity, location, description } of issues) {
  console.log(`  [${severity}] ${location.path}:${location.lines.begin} ${description}`);
}
if (hasCritical(report)) {
  console.error('Есть критические уязвимости, пайплайн остановлен');
  process.exit(1);
}
