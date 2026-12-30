# Отделение 141 — тестовое окружение
Ветка `staging` независима от `main`. Базовая версия 7.5.36, исходные правила и ресурсы не изменены.
Render: отдельный бесплатный web service; build `node staging-build.mjs`, start `node staging-server.mjs`, health `/healthz`.
Веб-сборка перенаправляет игровой API на собственный origin и показывает отметку TEST. CSP не позволяет клиентскому JavaScript обращаться к основному API. Сетевые матчи, очереди, чаты и сессии изолированы в памяти отдельного процесса. LocalStorage разделён адресами сайтов. Тестовый сайт не индексируется; доступ по ссылке не является приватным или парольным.
Локальная проверка: `node staging-build.mjs && node --test tests/staging.test.mjs tests/online.test.mjs tests/online-slavik.test.mjs`. Запуск: `node staging-server.mjs` (PORT 8080 по умолчанию).
Для экспериментов изменять только staging. Основной сайт обновлять отдельно после явного согласования.
