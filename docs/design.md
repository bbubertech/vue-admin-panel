# Design notes

The panel is a work tool for the people who run a company's day-to-day operations:
they search customers, fix a record, check who changed what, and import a spreadsheet
on Monday morning. It should feel like a well-kept ledger, not a marketing site.

## Palette

| Token    | Hex       | Use |
|----------|-----------|-----|
| paper    | `#F4F6F7` | app background, cool and neutral |
| surface  | `#FFFFFF` | tables, forms, panels |
| ink      | `#16202A` | text and the sidebar |
| muted    | `#5A6875` | secondary text, column headers |
| rule     | `#D9E0E5` | hairlines between rows and around panels |
| pine     | `#1E5A47` | primary actions, current page |
| amber    | `#D99A1E` | focus ring and the "you are here" marker on usage rulers |
| brick    | `#B23A26` | destructive actions and errors |

## Type

IBM Plex Sans (variable), one family. Body 14px / 1.5 for dense tables, headings
semibold at 20px and 28px. Numbers use tabular figures so columns line up. Sentence
case everywhere; no all-caps labels.

## Layout

```
+--------+-----------------------------------------------+
| rail   | Acme Logistics            search      Jane  v |
| 232px  +-----------------------------------------------+
|        | Customers                         [Import] [+] |
| Home   | [search........] [company v] [sort v]          |
| Cust.  | ---------------------------------------------- |
| Users  | Name            Email           Company   ...  |
| Audit  | ---------------------------------------------- |
| Import | rows, 40px high, hairline separators           |
| Plan   |                                                |
|        | 1-25 of 312                       < 1 2 3 >    |
+--------+-----------------------------------------------+
```

Content is left aligned on a single column with a max width of 1200px. The rail
collapses to icons below 1024px and turns into a drawer on phones.

## The one memorable thing

Plan limits are drawn as measuring rulers: a hairline scale with ticks at each
quarter, the limit written at the right end, and an amber marker where usage sits.
It is the only place with a drawn graphic and the only motion on page load (the marker
slides to its value once). Everything else stays quiet.

## Motion

- Usage markers slide in once on first load.
- Buttons darken on hover and press down 1px on click.
- The rail and dialogs open with a short transition that shows what changed.
- No scroll-triggered fades. `prefers-reduced-motion` turns every transition off.
