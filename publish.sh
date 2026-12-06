#!/usr/bin/env bash
#
# Публикация калькулятора на GitHub Pages в три шага.
#   ./publish.sh <твой-github-логин>
#
# Скрипт открывает страницу создания репозитория, пушит коммит и открывает
# настройки Pages. Вход в GitHub делает Git Credential Manager в браузере —
# пароль и токены в терминале не вводятся.

set -euo pipefail

USER="${1:-}"
if [[ -z "$USER" ]]; then
  echo "Использование: ./publish.sh <твой-github-логин>"
  echo "Пример:        ./publish.sh aaronmataev"
  exit 1
fi

REPO="calculator"
ORIGIN="https://github.com/$USER/$REPO"
SITE="https://$USER.github.io/$REPO/"

if [[ ! -f index.html || ! -d .git ]]; then
  echo "Запусти скрипт из папки calculator (там, где лежит index.html)."
  exit 1
fi

echo "Шаг 1/3. Открываю создание репозитория $REPO..."
open "https://github.com/new?name=$REPO&visibility=public" 2>/dev/null ||
  echo "Открой вручную: https://github.com/new (имя $REPO, Public, без README)"

echo "        Создай пустой репозиторий и нажми Enter."
read -r -p "        → " _

echo "Шаг 2/3. Пушу код. Если браузер попросит вход — разреши."
git remote remove origin 2>/dev/null || true
git remote add origin "$ORIGIN.git"
git push -u origin main

echo "Шаг 3/3. Открываю Settings → Pages..."
open "$ORIGIN/settings/pages" 2>/dev/null || true

cat <<TEXT

Осталось два клика в браузере:
  • Source → GitHub Actions
  • вкладка Actions → дождаться зелёного workflow

Сайт: $SITE
TEXT
