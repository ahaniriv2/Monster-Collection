#!/bin/bash
set -e
cd "$(dirname "$0")"
if curl -fsS http://localhost:4173/ >/dev/null 2>&1; then
  open 'http://localhost:4173/'
  echo 'Приложение уже работает: http://localhost:4173/'
  exit 0
fi
BUNDLED_NODE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
if [ -x "$BUNDLED_NODE" ]; then
  NODE_BIN="$BUNDLED_NODE"
elif command -v node >/dev/null 2>&1; then
  NODE_BIN="$(command -v node)"
else
  echo 'Для локального запуска нужен Node.js 24: https://nodejs.org/'
  read -r -p 'Нажмите Enter, чтобы закрыть окно.'
  exit 1
fi
if [ ! -f dist/index.html ]; then
  echo 'Сначала выполните pnpm install и pnpm build по инструкции README.md.'
  read -r -p 'Нажмите Enter, чтобы закрыть окно.'
  exit 1
fi
open 'http://localhost:4173/'
echo 'Monster Collection: http://localhost:4173/'
echo 'Оставьте это окно открытым. Для остановки нажмите Ctrl+C.'
exec "$NODE_BIN" scripts/serve.mjs
