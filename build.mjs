/**
 * Сборка статики для хостинга: кладём в dist/ только то, что нужно браузеру.
 * Тесты, конфиги Playwright и node_modules в деплой не попадают.
 */
import { cp, mkdir, rm } from 'node:fs/promises';

const FILES = ['index.html', 'style.css', 'app.js', 'favicon.svg'];

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });

for (const file of FILES) {
  await cp(file, `dist/${file}`);
}

console.log(`dist/ готов: ${FILES.join(', ')}`);
