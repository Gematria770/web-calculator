# Публикация калькулятора

**Статус: опубликовано.**
Сайт — <https://gematria770.github.io/web-calculator/>,
репозиторий — <https://github.com/Gematria770/web-calculator>.
Деплой автоматический: `git push` → тесты → публикация (workflow `.github/workflows/deploy.yml`).

Ниже — инструкция на случай переезда или публикации с нуля.

Статика без бэкенда, поэтому подойдёт любой бесплатный хостинг статических сайтов.
Всё, что нужно сайту, собирается в `dist/` командой `npm run build` — там только
`index.html`, `style.css`, `app.js` и `favicon.svg`.

## Что уже готово в репозитории

| Файл | Зачем |
|---|---|
| `build.mjs` | собирает `dist/` из четырёх файлов |
| `.github/workflows/deploy.yml` | GitHub Actions: тесты → сборка → публикация на Pages |
| `netlify.toml` | команда сборки и `publish = "dist"` для Netlify |
| `vercel.json` | то же для Vercel |
| `.gitignore` | `dist/`, `node_modules/`, отчёты Playwright не попадают в git |

Проверено локально: `dist/` открывается не только с корня домена, но и из подпапки
(как `https://ник.github.io/calculator/`) — все пути в `index.html` относительные.

---

## Вариант 1. GitHub Pages — рекомендую

**Плюсы:** бесплатно навсегда, HTTPS, автодеплой по `git push`, заодно витрина CI
(тесты гоняются перед публикацией — хорошо смотрится в портфолио QA).
**Минус:** нужен аккаунт GitHub; адрес вида `https://<ник>.github.io/calculator/`.

1. Создать **пустой** репозиторий `calculator` (Public) на <https://github.com/new>.
   README, `.gitignore` и лицензию **не** добавлять — они уже есть.
2. В терминале:

   ```bash
   cd calculator
   git remote add origin https://github.com/<ник>/calculator.git
   git push -u origin main
   ```

   При первом `push` Git Credential Manager откроет браузер — войти в GitHub и разрешить.
3. В репозитории: **Settings → Pages → Source: GitHub Actions**.
4. Вкладка **Actions** → workflow «Deploy to GitHub Pages» → дождаться зелёных галочек
   (тесты занимают ~2 минуты).
5. Сайт: `https://<ник>.github.io/calculator/`

Если назвать репозиторий `<ник>.github.io`, сайт откроется на корне домена:
`https://<ник>.github.io/`.

**Обновление:** `git push` — workflow пересоберёт и переопубликует сайт сам.

---

## Вариант 2. Netlify Drop — самый быстрый

1. `npm run build`
2. Открыть <https://app.netlify.com/drop>
3. Перетащить папку `dist` в окно браузера.
4. Получится `https://случайное-имя.netlify.app`. Переименовать:
   **Site configuration → Change site name** → например `aaron-calculator` →
   `https://aaron-calculator.netlify.app`

Без терминала и без установки, HTTPS включён сразу. Позже к этому же сайту можно
подключить GitHub-репозиторий, и деплой станет автоматическим по `netlify.toml`.

---

## Вариант 3. Surge.sh — только терминал

```bash
npx surge dist aaron-calculator.surge.sh
```

Первый запуск спросит email и пароль — так создаётся аккаунт, отдельная регистрация
на сайте не нужна. Если имя занято, Surge предложит свободное.

---

## Вариант 4. Cloudflare Pages / Vercel

Оба бесплатны и умеют деплой из GitHub-репозитория. Для Vercel:
`npx vercel --prod` в папке проекта (конфиг `vercel.json` уже лежит).

---

## Про «бесплатный домен» — честно

Бесплатных доменов **второго уровня** (`.tk`, `.ml`, `.ga`, `.com`) больше нет:
Freenom перестал выдавать их в 2023–2024. Бесплатно доступны только поддомены
хостинга: `*.github.io`, `*.netlify.app`, `*.pages.dev`, `*.surge.sh`, `*.vercel.app`.

Если хочется красивее, есть три пути:

| Вариант | Что получится | Цена | Сложность |
|---|---|---|---|
| [is-a.dev](https://www.is-a.dev) | `арон.is-a.dev` за pull request в их GitHub-репозиторий | бесплатно | средняя, нужен PR |
| [eu.org](https://nic.eu.org) | `арон.eu.org` | бесплатно | модерация недели–месяцы |
| Свой домен у Cloudflare Registrar / Namecheap | `калькулятор.dev` | ~$10–15/год | лёгкая, 10 минут |

Свой домен подключается в настройках хостинга (Custom domain) + две DNS-записи;
на Netlify и GitHub Pages HTTPS-сертификат выпускается автоматически.

---

## Проверка после публикации

- открыть ссылку на телефоне — вёрстка должна подстроиться под узкий экран;
- `7 × 6 =` → `42`, `200 + 10 % =` → `220`;
- в DevTools → Network не должно быть 404;
- в адресной строке — замок (HTTPS).
