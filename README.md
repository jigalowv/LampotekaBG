# Настолки

Один Cloudflare Worker: отдаёт Angular (static assets), API на Hono (/api), D1 для пользователей,
Durable Object для чата. Всё доступно на бесплатном тарифе (с дневными лимитами).

## Discord
https://discord.com/developers/applications → New Application → OAuth2.
Скопируйте Client ID и Client Secret, добавьте Redirects:
- http://localhost:4200/api/auth/discord/callback
- https://ВАШ-АДРЕС/api/auth/discord/callback

## Локально (нужна свежая LTS-версия Node.js)
    npm install
    cp .dev.vars.example .dev.vars   # заполнить
    npm run db:local
    npm run build                    # один раз, чтобы появилась папка dist
    npm run dev:api                  # терминал 1
    npm run dev:web                  # терминал 2 → http://localhost:4200

## Деплой
    npx wrangler login
    npx wrangler d1 create boardgames     # id вставить в wrangler.jsonc
    # в wrangler.jsonc указать настоящий APP_URL (без / на конце)
    npm run db:remote
    npm run deploy
    npx wrangler secret put DISCORD_CLIENT_ID
    npx wrangler secret put DISCORD_CLIENT_SECRET
    npx wrangler secret put SESSION_SECRET

## Как расширять
- API: новый файл в worker/ и `app.route(...)` в worker/index.ts
- Страница: компонент в web/app и строка в routes.ts
- База: новый файл в migrations/
- Комнаты: /api/chat/<имя> уже создаёт отдельную комнату
