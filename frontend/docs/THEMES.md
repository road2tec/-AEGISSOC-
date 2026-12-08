# AegisSOC themes

The frontend has five themes. Every colour is a CSS variable, so components never hard-code colours and all of them re-colour when the theme changes.

| id | Name | Brand | Accent | Page | Kind |
|---|---|---|---|---|---|
| `aegis` (default) | Aegis | shield blue `#1d4ed8` | signal cyan `#06b6d4` | `#f5f8ff` | light |
| `sentinel` | Sentinel | guard green `#047857` | caution amber `#f59e0b` | `#f4faf7` | light |
| `cipher` | Cipher | encryption violet `#6d28d9` | fuchsia `#d946ef` | `#f8f6ff` | light |
| `lagoon` | Lagoon | network teal `#0f766e` | coral rose `#f43f5e` | `#f3fafa` | light |
| `midnight` | Midnight | indigo `#6366f1` | cyan `#22d3ee` | `#090d1a` | dark |

## How it works

1. **Tokens.** `src/styles/themes.css` has one `[data-theme="id"]` block per theme. Each value is an RGB triplet such as `--brand-600: 37 99 235;`.
   - Shared values live in `:root, [data-theme]` and are overridden per theme: neutrals and the status colours (success, warning and danger, each with a base, `-soft` and `-ink` value).
   - Tokens:
     - `brand-50…950` and `accent-50…950`: brand and accent scales
     - `page`: page background
     - `surface`: cards, inputs and menus (used in place of white)
     - `tint-1/2/3`: subtle fill, border and strong border
     - `ink`, `ink-soft`, `ink-muted`: text, soft text and muted text
     - `glow`: shadow and glow colour
     - `primary` and `primary-hover`: button fill
     - `grad-from` and `grad-to`: solid gradients behind white icons and text
     - `sidebar-*`: sidebar and auth brand panel
2. **Tailwind mapping.** `tailwind.config.js` maps every token to `rgb(var(--token) / <alpha-value>)`. Classes like `bg-brand-50`, `text-ink-muted`, `border-tint-2` and `bg-surface/70` therefore follow the theme, including opacity modifiers.
3. **Dark theme.** In `midnight`, the brand and accent scales are re-ordered: 50–300 are dark tints and 700–950 are light. Classes like `bg-brand-50 text-brand-700` stay readable with no `dark:` variants. Use `primary` for button fills and `grad-*` for gradients behind white content, never `brand-600` (it is light in the dark theme).
4. **No flash.** A tiny inline script in `index.html` reads `localStorage["aegissoc-theme"]`, validates it against the list of ids and sets `data-theme` on `<html>` before first paint.
5. **Provider.** `src/theme/ThemeProvider.tsx` does four things:
   - reads the stored theme, rejecting unknown values
   - sets `data-theme` synchronously in `setTheme`, before React re-renders
   - persists the choice, with storage access wrapped in `try/catch`
   - exposes `useTheme()`
6. **Switcher.** `src/theme/ThemeSwitcher.tsx` is a palette button with a popover. It is used in the public header, the auth pages and the app header.
   - Swatches and a check mark show the active theme.
   - Keyboard: Arrow keys, Home, End, Enter, Escape and Tab.
   - It closes on Escape or on a click outside.
7. **Charts.** SVG presentation attributes do not resolve CSS variables, so `src/theme/useChartColors.ts` reads the computed variables from `<html>` and returns concrete `rgb()` strings. These cover the grid, ticks, axis, brand, accent, status colours and tooltip, and the hook recomputes when the theme changes. Hand-drawn SVG (the landing illustration) uses Tailwind `fill-*` and `stroke-*` classes instead, because those are CSS properties and do resolve variables.

## Adding a theme

1. Copy one light block in `src/styles/themes.css` into `[data-theme="yourid"] { … }`.
   - Set all 11 brand steps and all 11 accent steps.
   - Set `page`, `primary`, `primary-hover`, `glow`, `grad-from`, `grad-to`, `sidebar-from` and `sidebar-to`.
   - For a dark theme, also override the neutrals and status colours and set `color-scheme: dark` (copy `midnight`).
2. Add the id to `THEME_IDS` and a `THEMES` entry (label, description, `dark`, three swatch hex values) in `src/theme/themes.ts`.
3. Add the id to the `THEMES` array in the inline script in `index.html`.
4. Run `npm test`. `themes-css.test.ts` checks that every id has a complete block and is known to `index.html`.
5. Run the visual QA. The contrast audit reports any text below WCAG AA on solid backgrounds.

## Visual QA

```
npm run build
npx vite preview --port 4173
npm run screenshots
```

- **What it does.** `scripts/screenshots.mjs` uses the installed Chrome through `playwright-core`. It captures the landing, login, dashboard, alerts and alert-detail pages in every theme at 1920×1080, 1366×768, 1280×720, 768×1024, 390×844 and 360×800, and writes `test-results/screenshots/report.json`.
- **What it checks:**
  - horizontal overflow
  - reveal sections left hidden
  - charts with no drawn marks
  - console errors
  - WCAG AA text contrast on solid backgrounds
  - theme persistence after reload, and rejection of an unknown stored value
- **Mock data.** App pages are served by test-only fixtures (`scripts/fixtures.mjs`) through request interception. The app itself never shows invented data.
- **Filters.** `THEMES`, `PAGES` and `WIDTHS` can be set to comma-separated lists to run a subset.
