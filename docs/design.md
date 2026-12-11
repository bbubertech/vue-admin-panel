# Design notes

The panel is a work tool for the people who run a company's day-to-day operations:
they search customers, fix a record, check who changed what, and import a spreadsheet
on Monday morning. It should feel like a well-kept ledger, not a marketing site.

## Palette

| Token    | Hex       | Use |
|----------|-----------|-----|
| paper    | `#F4F6F7` | app background, cool and neutral |
| surface  | `#FFFFFF` | tables, forms, panels |
| ink      | `#16202A` | text, section rules, the avatar |
| muted    | `#5A6875` | secondary text, column headers |
| rule     | `#D9E0E5` | hairlines between rows and around panels |
| pine     | `#1E5A47` | primary actions, current page |
| amber    | `#D99A1E` | focus ring and the "you are here" marker on usage rulers |
| brick    | `#B23A26` | destructive actions and errors |

## Type

IBM Plex Sans (variable) for text, 14px / 1.5 for dense tables. Headings and large
figures use IBM Plex Sans Condensed, which reads like the column heads of a ledger and
fits a long company name into the rail. Numbers use tabular figures so columns line up.
Sentence case everywhere; no all-caps labels.

## Layout

```
+--------------+---------------------------------------------+
| Opsdesk      |  Overview                                   |
| Demo Company |  64 customers and 6 people on the           |
| Growth plan  |  team, well within the Growth plan.         |
|              |                                             |
|  Overview    |  Growth plan ----------------- $49 a month  |
|  Customers 64|  Customers          64 of 5,000             |
|  Team       6|  |----|----|----|----|  (labelled ruler)    |
|  Audit log   |                                             |
|  Import      |  Logbook ------------------- Full audit log |
|  Plan        |  Today      14:05  SD Selin changed ...     |
|              |             12:28  SD Selin added ...       |
|  customers ▕ |  Yesterday  ...                             |
|  team     ▕  |                                             |
|  SD Selin  ⇥ |                                             |
+--------------+---------------------------------------------+
```

The rail sits on the same paper as the page, separated by one hairline, so the panel
reads as one sheet rather than a dark frame around a white box. It carries the company,
counts next to the pages, two pocket rulers for the plan, and the signed-in person.
Content is left aligned in one column, at most 1160px wide. The rail becomes a drawer
on phones.

## The one memorable thing

Plan limits are drawn as measuring rulers: a hairline scale with ticks at each
quarter, the limit written at the right end, and an amber marker where usage sits.
The same instrument appears at three sizes: large with labelled ticks on the overview,
in the rail as a pocket version, and across the top of the sign-in page. The current
page in the rail carries the same amber marker. The large ruler's marker slides to its
value once on load; that is the only motion that is not a response to the user.

## Motion

- Usage markers slide in once on first load.
- Buttons darken on hover and press down 1px on click.
- The rail and dialogs open with a short transition that shows what changed.
- No scroll-triggered fades. `prefers-reduced-motion` turns every transition off.
