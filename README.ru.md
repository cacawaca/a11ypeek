# a11ypeek

![a11ypeek: ошибки доступности в HTML и как их исправить](docs/cover.svg)

**Страница от ИИ выглядит нормально, но без мыши или со скринридером ею не воспользоваться. a11ypeek читает HTML и показывает очевидные причины.**

[English version](README.md)

```console
$ npx github:cacawaca/a11ypeek index.html
index.html

  html-lang  WCAG 3.1.1 Language of Page (A)
    2:1     error    <html> has no lang attribute
                     <html>
    Fix: Set the language of the text, so that a screen reader uses the right voice: <html lang="en">.

  click-handler  WCAG 2.1.1 Keyboard (A), 4.1.2 Name, Role, Value (A)
    6:3     error    <div> reacts to a click but has no role, no tabindex, no keyboard handler
                     <div class="card" onclick="openMenu()">
    Fix: Use <button type="button">: it gets focus, reacts to Enter and Space, and is announced as a button.

  button-name  WCAG 4.1.2 Name, Role, Value (A)
    7:3     error    button contains only an icon and has no name
                     <button>
    Fix: Name the action: <button aria-label="Close">, or put visible text next to the icon.

  form-label  WCAG 3.3.2 Labels or Instructions (A), 4.1.2 Name, Role, Value (A)
    8:9     warning  input type="email" has only a placeholder, no label
                     <input type="email" placeholder="Your email">
    Fix: Add a visible label: <label for="email">Email</label> <input id="email">. A placeholder disappears when typing starts.

1 file: 3 errors, 1 warning.
Static checks find only part of the problems. Contrast, focus order, visible focus and whether the texts
make sense need a browser: go through the page with the Tab key and with a screen reader.
```

## Как запустить

```bash
npx github:cacawaca/a11ypeek index.html     # один файл
npx github:cacawaca/a11ypeek public/        # все .html и .htm внутри
curl -s https://example.com | npx github:cacawaca/a11ypeek -
```

Нужен Node.js 20 или новее. Без зависимостей, без браузера, без сети. У каждой находки есть место, критерий [WCAG 2.2](https://www.w3.org/TR/WCAG22/) и способ исправить, так что вывод можно сразу отдать ассистенту, который писал страницу. Сообщения на английском.

## Что проверяется

| Правило | Что находит | WCAG |
| :- | :- | :- |
| `img-alt` | картинки, кнопки-картинки и `svg role="img"` без текстового описания | 1.1.1 |
| `form-label` | поля без подписи (только placeholder даёт предупреждение) | 3.3.2, 4.1.2 |
| `button-name`, `link-name` | кнопки и ссылки из одной иконки, которые читаются просто как «кнопка» или «ссылка» | 4.1.2, 2.4.4 |
| `click-handler` | `onclick` на `div` или `span` без роли, tabindex и обработки клавиш | 2.1.1 |
| `heading-order` | пропущенные уровни, пустые заголовки, нет h1 | 1.3.1 |
| `html-lang`, `page-title` | язык не указан или неверный, заголовок пустой или остался из шаблона | 3.1.1, 2.4.2 |
| `duplicate-id`, `missing-reference` | подписи и `aria-*`, которые указывают не туда или в никуда | 1.3.1, 4.1.2 |
| `aria-valid` | несуществующие роли и атрибуты `aria-*`, с подсказкой при опечатке | 4.1.2 |
| `nested-interactive` | кнопка внутри ссылки и подобное | 4.1.2 |
| `positive-tabindex` | `tabindex="1"` и больше | 2.4.3 |
| `zoom-disabled` | `user-scalable=no`, `maximum-scale` меньше 2 | 1.4.4 |
| `table-headers` | таблицы с данными без `th` | 1.3.1 |
| `autoplay` | видео и звук, которые включаются сами и без кнопок управления | 1.4.2, 2.2.2 |
| `frame-title` | iframe без названия | 4.1.2 |

Ошибка точно мешает кому-то пользоваться страницей. Предупреждение это вероятная проблема, на которую стоит взглянуть.

## Параметры

`--strict` считает ошибкой и предупреждения, `--ignore <правило>` отключает правило, `--all` показывает все места, `--json` выводит данные, `--rules` печатает список правил.
Коды возврата: 0 ошибок нет, 1 есть ошибки, 2 неверные параметры.

`<!-- a11ypeek: ignore img-alt -->` отключает правило на этой и следующей строке, без названия правила отключаются все. `a11ypeek: ignore-file` пропускает файл.

## Ограничения

- **Если ошибок нет, это ещё не значит, что страница доступна.** Проверка по исходнику находит только часть проблем. Контраст, видимый фокус, порядок фокуса, клавиатурные ловушки и смысл описаний проверяются в браузере и человеком: пройдите страницу клавишей Tab и послушайте её скринридером.
- Читаются файлы HTML, а не шаблоны JSX и Vue, скрипты не выполняются. Для приложения проверяйте HTML, который оно отдаёт.
- Файлы CSS не читаются: элемент, скрытый классом, считается видимым.
- Обработчики через `addEventListener` не видны.
- Куски HTML без `<html>`, `<head>` и doctype считаются фрагментами, у них не требуются язык, title и h1.

## Как это проверялось

Списки ролей и атрибутов сверены со спецификацией WAI-ARIA 1.2. Результаты на 22 публичных страницах сравнены с [axe-core](https://github.com/dequelabs/axe-core), запущенным в jsdom. По общим правилам a11ypeek на каждой странице нашёл не меньше, чем axe, кроме одного фрагмента шаблона, который он не считает страницей.

Похожее: [axe-core](https://github.com/dequelabs/axe-core) и [pa11y](https://github.com/pa11y/pa11y) проверяют готовую страницу в настоящем браузере и находят больше, в том числе контраст. В серьёзном проекте нужны они. [HTML-validate](https://gitlab.com/html-validate/html-validate) заодно проверяет корректность HTML. a11ypeek нужен для быстрого взгляда до этого, когда есть только файл.

## Лицензия

<!-- family -->
## Другие инструменты

Маленькие, без зависимостей, каждый делает одно дело.

| | |
| :- | :- |
| **Экономия токенов** | [bigreads](https://github.com/cacawaca/bigreads) · [cachebreak](https://github.com/cacawaca/cachebreak) · [codeskim](https://github.com/cacawaca/codeskim) · [ctxbill](https://github.com/cacawaca/ctxbill) · [jsonslim](https://github.com/cacawaca/jsonslim) · [schemabrief](https://github.com/cacawaca/schemabrief) · [abbench](https://github.com/cacawaca/abbench) |
| **Дизайн** | [contrastfix](https://github.com/cacawaca/contrastfix) · [darkgap](https://github.com/cacawaca/darkgap) · [design-direction](https://github.com/cacawaca/design-direction) · [huekit](https://github.com/cacawaca/huekit) · [offgrid](https://github.com/cacawaca/offgrid) · [sloplook](https://github.com/cacawaca/sloplook) · [spriteproof](https://github.com/cacawaca/spriteproof) |
| **Безопасность** | [hiddenink](https://github.com/cacawaca/hiddenink) · [redactpipe](https://github.com/cacawaca/redactpipe) · [skillguard](https://github.com/cacawaca/skillguard) · [staylane](https://github.com/cacawaca/staylane) |
| **Код и агенты** | [shiftbook](https://github.com/cacawaca/shiftbook) · [agentsync](https://github.com/cacawaca/agentsync) · [diffdesk](https://github.com/cacawaca/diffdesk) · [envgap](https://github.com/cacawaca/envgap) · [ghostimport](https://github.com/cacawaca/ghostimport) · [handoff](https://github.com/cacawaca/handoff) · [lazyscan](https://github.com/cacawaca/lazyscan) · [realapi](https://github.com/cacawaca/realapi) · [truexit](https://github.com/cacawaca/truexit) · [winwise](https://github.com/cacawaca/winwise) |
| **Разработка ИИ-приложений** | [anytoken](https://github.com/cacawaca/anytoken) · [fakellm](https://github.com/cacawaca/fakellm) · [jsonmend](https://github.com/cacawaca/jsonmend) · [mcpcheck](https://github.com/cacawaca/mcpcheck) · [mdchunk](https://github.com/cacawaca/mdchunk) · [minieval](https://github.com/cacawaca/minieval) · [sturdyfetch](https://github.com/cacawaca/sturdyfetch) |
| **Тексты и данные** | [csvpeek](https://github.com/cacawaca/csvpeek) · [deslop](https://github.com/cacawaca/deslop) · [i18ngap](https://github.com/cacawaca/i18ngap) · [keepaccents](https://github.com/cacawaca/keepaccents) · [readmeproof](https://github.com/cacawaca/readmeproof) · [texttraps](https://github.com/cacawaca/texttraps) · [srtcheck](https://github.com/cacawaca/srtcheck) |
<!-- /family -->

MIT
