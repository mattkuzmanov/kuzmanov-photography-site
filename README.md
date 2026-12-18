# Kuzmanov Photography — сайт

Статичен сайт (index.html + изображения), хостван в Netlify (проект `leafy-faloodeh-5ff11a`).

- Няма build стъпка: Netlify публикува съдържанието на корена на хранилището.
- Промените минават през pull request; след merge в `main` Netlify публикува автоматично.
- Дизайн „Stories“ (декември 2026). Общият код е в `assets/`: `core.js` (галерия, lightbox, контакти), `photos.js` (списъкът със 111 портрета), шрифтове и по-малки WebP версии на снимките (`assets/img/t400` за решетката, `assets/img/l1400` за lightbox). Оригиналите са в `images/portraits-2026/`.
- Нов портрет: добави го в `images/portraits-2026/{full,thumbs}/`, направи 400px и 1400px WebP версии в `assets/img/` и добави ред в `assets/photos.js`.
- Формата за запитване (`#inquiry`) използва Netlify Forms (име на формата: `inquiry`, страница за благодарност `thanks.html`). В Netlify трябва да е включено Forms → form detection и имейл известие за нови запитвания. Ако изпращането не успее, формата отваря имейл с попълнения текст.
