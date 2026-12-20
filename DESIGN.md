# ANOMASWPR Design System

Design tokens and visual principles for ANOMASWPR, transferred from the
`Foundations` page of the Penpot file `Main` (token set `anomaswpr/base`,
theme `anomaswpr/default`).

## Navigation

Viewport (pan and zoom with on-screen controls) is the only navigation model
for the game field. The interaction mode starts in "Pan", so clicking a cell
does not perform an action until the player explicitly selects "Reveal" or
"Flag".

## Design Principles

- **Responsive Minesweeper.** The project is a visual variation of
  Minesweeper that makes the game comfortable to play on screens of any size,
  with both touch controls and mouse controls.
- **Simplicity inside and out.** Ease of use is reflected in a simple visual
  style and a minimalist UI.
- **TailwindCSS-driven styling.** Styling is implemented through TailwindCSS
  capabilities and tools.

### Interaction and accessibility rules

- Body text is `16px`; arrow glyphs (`← ↑ → ↓`) are `16px`, centered in flex
  layouts.
- Text and borders use `#292524` on `#FAFAF9`. Minimum touch targets are
  `40×96px` / `96×40px`.
- No state is communicated by color alone: cell states are distinguished by
  fill/background, the numbers on opened cells, and the cell's `aria-label`
  (flagged and anomaly cells are intentionally rendered without glyphs —
  see «Состояния интерактивных элементов»).
- In viewport navigation, `scale < 1` is an overview scale: only panning is
  allowed, while reveal and flag actions are blocked until the player zooms
  back to `scale >= 1` and explicitly selects an action mode again.

## Design Tokens

All values below come from the `anomaswpr/base` token set (37 tokens).
Values wrapped in `{}` are token references.

### Colors

| Token | Value | Role / Usage |
| --- | --- | --- |
| `color.bg.primary` | `#FAFAF9` | Page, buttons, grid |
| `color.bg.subtle` | `#F5F5F4` | Cell hover, underlayer |
| `color.text.primary` | `#292524` | Text, arrows, borders |
| `color.border.default` | `{color.text.primary}` (`#292524`) | `currentColor` alias |
| `color.fill.transparent` | `#00000000` (`none`) | Empty cell fill |
| `color.rose.600` | `#E11D48` | Accent |

### Typography

Token:

| Token | Font family | Size | Weight | Line height | Letter spacing | Text case | Decoration |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `type.title.sm` | IBM Plex Sans | `20px` | `600` | `1.2` | `2px` | `uppercase` | `none` |

Text style in the file's library (`type.body.md`, documented on
`Foundations`):

| Style | Font family | Size | Weight | Line height | Letter spacing |
| --- | --- | --- | --- | --- | --- |
| `type.body.md` | IBM Plex Sans | `16px` | `400` | `1.2` | `0` |

Weights used in the design: `400` for body text, `600` for labels and titles.

### Spacing

| Token | Value | Usage |
| --- | --- | --- |
| `spacing.2` | `2px` | Cell padding |
| `spacing.4` | `4px` | Grid padding, button underlayer |
| `spacing.8` | `8px` | Button padding, float offset |
| `spacing.20` | `20px` | Bottom / right offsets |
| `spacing.48` | `48px` | Margin around grid / frame |
| `spacing.96` | `96px` | Minimum button length |

### Border Radius and Border Width

| Token | Value | Usage |
| --- | --- | --- |
| `radius.lg` | `8px` | Grid, buttons, frame |
| `border.width.default` | `1px` | Inner border on all bordered elements |

### Sizing

| Token | Value | Usage |
| --- | --- | --- |
| `cell.visible.min` | `32px` | Minimum visible cell size token |
| `cell.visible.max` | `72px` | Maximum visible cell size token |
| `cell.outer.min` | `36px` | Minimum outer cell step (`visible + 2 × gutter`) |
| `cell.outer.max` | `76px` | Maximum outer cell step (`visible + 2 × gutter`) |
| `cell.gutter` | `2px` | Cell padding on each side |
| `button.horizontal.w` | `96px` | Horizontal arrow button width |
| `button.horizontal.h` | `40px` | Horizontal arrow button height |
| `button.vertical.w` | `40px` | Vertical arrow button width |
| `button.vertical.h` | `96px` | Vertical arrow button height |
| `button.text.w` | `480px` | Text button width |
| `button.text.h` | `48px` | Text button height |

### Motion

| Token | Value | Usage |
| --- | --- | --- |
| `motion.float.duration` | `1500ms` | Decorative floating animation duration |
| `motion.float.grid.offset.min` | `6px` | Grid float offset (start) |
| `motion.float.grid.offset.max` | `10px` | Grid float offset (end) |
| `motion.float.button.offset.min` | `4px` | Button float offset (start) |
| `motion.float.button.offset.max` | `6px` | Button float offset (end) |
| `motion.button.press.hover` | `1px` | Button content translation on hover |
| `motion.button.press.active` | `3px` | Button content translation on press |
| `motion.button.press.duration` | `150ms` | Button press translation duration |
| `motion.cell.hover.scale` | `0.96` | Cell scale on hover |
| `motion.cell.hover.duration` | `300ms` | Cell hover scale duration (`ease-out`) |
| `motion.cell.hover.bg.duration` | `500ms` | Cell hover background duration |

Additional motion notes from `Foundations`: the float animation uses
`ease-in-out`, infinite, alternate-reverse; button translation is `150ms`;
cell hover scale is `300ms ease-out`, background `500ms`.

### Cell Scale

The project uses the cell sizes implemented in code
(`src/entities/grid/constants.ts`, `src/app/index.css`):

```text
VIEWPORT_CELL_VISIBLE_BASE = 40px
VIEWPORT_CELL_OUTER_BASE = 40 + 2 × 2 = 44px
VIEWPORT_CELL_VISIBLE_MIN = 24px
VIEWPORT_CELL_VISIBLE_MAX = 64px
VIEWPORT_MIN_SCALE = 24 / 40 = 0.6
VIEWPORT_MAX_SCALE = 64 / 40 = 1.6
VIEWPORT_ZOOM_STEP = 1.25
VIEWPORT_SCENE_MARGIN = 48px
```

Responsive limits are set through CSS variables
`--viewport-cell-min-size` and `--viewport-cell-max-size` in `src/app/index.css`;
see the breakpoint table below.

Geometry constants used in code:

```text
GRID_BOX: outer gap 48px, inner gap 4px, border 1px
CELL_BOX: outer gap 2px, inner gap 1px, border 1px
```

Cell hover visual scale uses `motion.cell.hover.scale = 0.96`
(`hoverSize = visible × 0.96`).

## Состояния интерактивных элементов

Карта цветов для клеток игрового поля и кнопок режимов взаимодействия
(FR-019 / FR-020, Clarifications Session 2026-12-18). Используются только
существующие токены `anomaswpr/base`; новые токены и hex-значения не
вводятся.

### Клетки

| Состояние | Фон / заливка | Граница | Контент | Токены | Примечание |
| --- | --- | --- | --- | --- | --- |
| `closed` | прозрачный (`none`) | `color.border.default` | — | `color.fill.transparent`, `color.border.default` | состояние по умолчанию |
| `closed` hover | `color.bg.subtle` | `color.border.default` | — | `color.bg.subtle` | фон при наведении |
| `opened` | `color.bg.subtle` | `color.bg.subtle` | число 1–8 — `color.text.primary`; при 0 число не показывается | `color.bg.subtle`, `color.text.primary` | числа 1–8 единым цветом; без hover-анимаций |
| `flagged` | `color.rose.600` (Accent) | `color.border.default` | без иконки | `color.rose.600`, `color.border.default` | без hover-анимаций; состояние доступно через `aria-label` |
| аномалия (`opened` после поражения) | `color.text.primary` (`--text-primary` из TailwindCSS, `#292524`) | `color.border.default` (как у обычной клетки) | без иконки | `color.text.primary`, `color.border.default` | заменяет прежнее правило акцентного цвета аномалии (спека 001, FR-011) |

В коде фон клеток задаётся утилитами `.bg-subtle` (токен
`color.bg.subtle`) и `.bg-text-primary` (фон `color.text.primary` для
клетки-аномалии).

### Кнопки режимов взаимодействия

| Состояние режима | Фон | Граница | Дополнительно | Токены |
| --- | --- | --- | --- | --- |
| активный | `color.bg.subtle` | `color.border.default` | — | `color.bg.subtle`, `color.border.default` |
| неактивный | прозрачный | — | — | `color.fill.transparent` |
| заблокирован после конца игры | как у активного / неактивного | как у активного / неактивного | `opacity 50%`, клики не обрабатываются | без новых токенов |

Режим «Панорама» (Pan) остаётся доступным после окончания партии
(победы или поражения) и не блокируется.

### Доступность состояний

Состояния различаются числами открытых клеток, видимой блокировкой
кнопок (`disabled`, `opacity 50%`) и `aria-label` клетки (например,
`Cell <row>:<col>, <state>[, <содержимое>]`). Новые токены для этих
состояний не добавлялись.

## Responsive Breakpoints and Cell Scaling

Runtime viewport profiles are defined through TailwindCSS breakpoints using the
CSS variables `--viewport-cell-min-size` / `--viewport-cell-max-size`. The base
visible cell size is `40px` (`outer 44px`), and `scale = cellSize / 40px`.

| TailwindCSS breakpoint | Min cell size (visible / outer) | Max cell size (visible / outer) | Scale settings |
| --- | --- | --- | --- |
| base (`< lg`, `< 1024px`) | `24px` / `26.4px` | `64px` / `70.4px` | `scale 0.6…1.6`; initial `1`; zoom in and out available |
| `lg` (`≥ 1024px`, `< 1280px`) | `24px` / `26.4px` | `40px` / `44px` | `scale 0.6…1`; initial `1`; zoom out only, zoom-in capped at `1` |
| `xl` (`≥ 1280px`) | `40px` / `44px` | `40px` / `44px` | `scale = 1` fixed; zoom disabled, `+`/`−` hidden, wheel and pinch not intercepted |

Notes:

- TailwindCSS default breakpoints `sm` (`640px`) and `md` (`768px`) fall under
  the base profile: the first override starts at `lg` (`1024px`).
- Outer values above include the scaled `2px` gutter on each side of the
  visible cell.
- Cell sizes and zoom limits use the values implemented in code
  (`src/entities/grid/constants.ts`, `src/app/index.css`).
- Cells remain interactive at `scale >= 1` (visible cell at least `40px`,
  outer step at least `44px`). At `scale < 1` only panning is available.
