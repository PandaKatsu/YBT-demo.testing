# YBT demo.testing

Публичный Worker обслуживает только public и разрешённые маршруты API. Для запуска нужен отдельный постоянно работающий Node 24 с приватными материалами и SQLite на постоянном диске. Код в server/local.mjs читает ../trial. Для локального ИИ нужны ../tutor/engine.mjs, зависимости из tutor/package.json и проверенная модель Qwen2.5-1.5B-Instruct Q4_K_M в ../tutor/qwen.gguf. Без модели доступны обычные проверки.

1. Закрыть прямой доступ к порту Node на хосте. Подключить к нему именованный Cloudflare Tunnel по адресу http://localhost:3000.
2. Защитить имя хоста туннеля приложением Cloudflare Access с политикой Service Auth только для выделенного service token.
3. Для Worker задать секреты ORIGIN_HOST (только имя хоста туннеля), ACCESS_ID и ACCESS_SECRET (данные service token). Токен управления Cloudflare для этого не подходит. Без настроек API отвечает 503.
4. Из корня репозитория использовать npx wrangler deploy --config cloudflare/wrangler.jsonc только в выбранном аккаунте YBT. Проверить вход, выход и кабинет. Платежи отключены.

Проверка без публикации при запущенном тестовом сервере на 3001 — node cloudflare/test.mjs. Тест подменяет транспорт Cloudflare локальным запросом. Секреты и данные в Git не добавлять.
