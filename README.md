# Little Days

Русскоязычная карта для родителей в Bournemouth, Poole и Ringwood. Публичный сайт https://dorset-little-days.vercel.app/

## Разработка

Node.js 22 или новее, npm и Python 3. Выполните npm ci, npm run build и npm start. Откройте http://localhost:4173/. Файлы для Vercel создаются в dist. Не открывайте HTML напрямую, справочник загружается через fetch.

## Данные

Схема закрытой базы Neon находится в schema.sql. В public.places хранится одна запись на номер. Поле data содержит опубликованные сведения, sources — ссылки, reviewed — дату проверки. last_attempt и review_note предназначены только для редактора.

Встроенный public/places.json — снимок от 18 декабря 2026 г. При сборке production поверх него применяется PUBLIC_PLACES_JSON, содержащий только данные для публикации. Значение получается сериализацией списка item из запроса

    SELECT data || jsonb_build_object('sources',sources,'checked',reviewed) AS item
    FROM public.places ORDER BY id;

Не добавляйте в переменную пароли или рабочие заметки. Статический сайт работает без подключения браузера к базе. Сборка проверяет структуру до публикации. После изменения переменной требуется новая сборка на Vercel. Еженедельная проверка выполняется задачей ChatGPT владельца и зависит от доступа к Neon, Vercel и сайтам организаторов. Расписание задачи не переносится вместе с кодом.

## Карта

Leaflet 1.9.4. Приближённые центры почтовых индексов получены через Postcodes.io. Картографическая основа © Esri, HERE, Garmin, INCREMENT P, USGS, METI/NASA, NGA, OpenStreetMap contributors, GIS User Community. На крупных масштабах используются тайлы OpenStreetMap. Номер в URL после # открывает карточку. Избранное сохраняется в localStorage браузера.
