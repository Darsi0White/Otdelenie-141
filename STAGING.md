# Отделение 141 — тестовое окружение
Ветка `staging` независима от `main`. Базовая версия 7.5.36, исходные правила и ресурсы не изменены.
По умолчанию тестовая сборка — статический сайт Cloudflare без онлайна: `node staging-build.mjs`, каталог `public-staging`. Кнопка «Онлайн» открывает страницу «Онлайн-режим отключён в тестовой версии». Запросы к игровому API и восстановление онлайн-сессий заблокированы; CSP предотвращает обращение к внешнему API. LocalStorage разделён адресами сайтов. Сайт не индексируется; доступ по ссылке не является приватным или парольным.
Отдельный сервер Render пока не развёрнут. Для будущего отдельного онлайна предусмотрена сборка `node staging-build.mjs --online`, запуск `node staging-server.mjs`, health `/healthz`.
Локальная проверка офлайн-сборки: `node staging-build.mjs && node --test tests/staging-offline.test.mjs`. Проверка будущего сервера: `node staging-build.mjs --online && node --test tests/staging.test.mjs tests/online.test.mjs tests/online-slavik.test.mjs`.
Для экспериментов изменять только staging. Основной сайт обновлять отдельно после явного согласования.

## Эксперимент VENT / Poisonika
Только офлайн-сборка: прямые клики по 4 болтам в комнате Вити, скрытая реакция на спешку, после победы выбор двери или шахты, второй люк и обычная дуэль с Poisonika (5 HP, дробовик, без предметов). После секретной дуэли сюжет возвращается к Ростику. Демо Вити тоже позволяет открыть шахту. Арт без наушников. Сборка из staging-vent-build.mjs, staging-vent-runtime.txt, vent-rules.mjs и poisonika-art.b64; проверить node --test tests/vent-poisonika.test.mjs tests/staging-offline.test.mjs после сборки.
