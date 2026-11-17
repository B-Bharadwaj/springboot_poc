# Design

## Direction

Order POC looks like a calm, modern operations dashboard. One indigo accent (`#4f46e5`) marks everything you can act on or that is "current": primary buttons, the active sidebar link, links, focus rings and the ADMIN badge. Everything else is a cool neutral, so status colours (green, amber, red, blue) only appear when they mean something. Surfaces are white cards with a 14px radius, a hairline border and a very soft shadow, on a faintly blue-grey page, with generous spacing on a 4px grid. Text is set in Inter with tight headings and tabular numbers for prices and quantities. The one deliberately bold moment is the sign-in screen: a deep indigo gradient panel with a faint grid and the four order statuses drawn as a track, which gives the demo an identity without stock photos. Dark mode keeps the same structure on deep navy surfaces rather than pure black.

## Dependencies and why

- **CSS approach: plain CSS with design tokens (CSS custom properties), no component library.** The app is a small demo that must stay easy to explain in a code review, and a token file plus about ten small components is less to learn than a library's API. It also keeps the bundle small.
- **Icons: `lucide-react`.** One consistent outline set; only the icons that are imported end up in the build.
- **Font: Inter (`@fontsource-variable/inter`).** It is bundled with the app, so the demo looks the same offline and makes no request to a font CDN.

## Tokens

All values live in `src/styles/tokens.css`. Components never use a raw colour; they use a token, which is what makes the dark theme a single block of overrides.

| Group | Tokens |
|---|---|
| Surfaces | `--bg`, `--surface`, `--surface-2`, `--border`, `--border-strong` |
| Text | `--text`, `--text-muted`, `--text-faint` |
| Accent | `--accent`, `--accent-hover`, `--accent-soft`, `--accent-text`, `--on-accent` |
| Status | `--success-*`, `--warning-*`, `--danger-*`, `--info-*` (a `-text` and a `-soft` each) |
| Type scale | `--fs-xs` 12px, `--fs-sm` 13px, `--fs-md` 15px, `--fs-lg` 17px, `--fs-xl` 20px, `--fs-2xl` 26px, `--fs-3xl` 34px |
| Spacing | `--sp-1` 4px to `--sp-12` 48px |
| Radius | `--radius-sm` 6px, `--radius-md` 10px, `--radius-lg` 14px, `--radius-xl` 20px, `--radius-full` |
| Shadow | `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--focus-ring` |

## Themes

The theme is the `data-theme` attribute on `<html>` (`light` or `dark`). `src/theme.js` reads the saved choice from `localStorage` (key `theme`), or the operating system setting the first time. A small inline script in `index.html` sets the attribute before the first paint, so the page never flashes the wrong theme.

## Components

In `src/components`, each a small file:

| Component | Use |
|---|---|
| `Button` | `variant`: primary, secondary, ghost, danger. `loading` shows a spinner and disables it. |
| `Input`, `PasswordInput` | Label, optional hint, error text under the field; the password one has show/hide. |
| `PasswordStrength` | Four bars and a word. A hint only; the backend rule is 8 to 72 characters. |
| `Card` | White rounded surface. |
| `Badge`, `RoleBadge` | Pills. USER is grey, ADMIN is indigo. |
| `Alert` | Inline error, success or info message. |
| `Toast` (`ToastProvider`, `useToast`) | Short messages that slide in bottom right and leave after 5 seconds. |
| `Modal` | Dialog with focus kept inside; Escape or an outside click closes it. |
| `Table` | Styled table that scrolls sideways on phones; with `cards`, each row becomes a card below 720px. |
| `PageHeader` | Page title, grey subtitle and action buttons. |
| `ConfirmDialog` | "Are you sure?" dialog built on `Modal`; an error from the action shows inside it. |
| `ProductTile` | Stands in for a product image: the product id picks one of ten vivid gradients. The text is the model code when the name ends with one (C10 for "BlueArmor C10"), otherwise the initials. `tileColours` gives products that share a name different colours. |
| `StockBadge` | Reads only the backend's `availability`, `quantity` and `stockLeft`; no stock rule in the browser. ADMIN: In stock (green), Low stock (amber), Out of stock (red). USER: In stock (grey), Only N left (amber, from `stockLeft`) or Out of stock (red). Guest: In stock (grey) or Out of stock (red). |
| `StatusBadge` | Order status pill: PLACED indigo, SHIPPED amber, DELIVERED green. Any other value (old rows may say NEW or PAID) is a grey pill with the text as it is. |
| `OrderProgress` | Three steps (Placed, Shipped, Delivered) filled up to the order's status. It uses only the status, because the API returns no dates per step. |
| `LiveIndicator` | The pulsing dot, "Live, auto-refreshing every 30 s" and a pause button while polling; plain "All orders delivered" or "No orders in progress" otherwise. The timer is the `useLiveRefresh` hook in `src/useLiveRefresh.js`, on only while an order is PLACED or SHIPPED. |
| `OrderItems` | The lines of one order with line totals and the total. No tiles here: an order line only carries the product name, not its id. |
| `Skeleton` | Shimmering placeholder while data loads. |
| `EmptyState` | Icon, title and text for "nothing here" screens. |
| `AppShell`, `Sidebar`, `TopBar`, `UserMenu`, `ThemeToggle` | The frame around every logged-in page. |
| `AuthLayout` | The split screen used by sign in, register, forgot and reset password. |

## Stylesheets

All in `src/styles`, loaded in this order by `index.css`:

| File | Holds |
|---|---|
| `tokens.css` | Every colour, size, radius and shadow, for both themes. |
| `base.css` | Reset, typography and the focus ring. |
| `components.css` | The reusable components above. |
| `shell.css` | Sidebar, top bar and user menu. |
| `auth.css` | The split-screen sign-in layout. |
| `pages.css` | Page header, Products, Place order, and the table-to-cards rule. |
| `screens.css` | Dashboard, Orders and Demo tools. |

`src/pages/Overview.css` holds the styles used only by the Overview page.

## Accessibility rules

- Every input has a `<label>`; errors are linked with `aria-describedby` and `aria-invalid`.
- One visible focus ring (`--focus-ring`) on every focusable element.
- Text colours are chosen for a contrast ratio of at least 4.5:1 in both themes.
- Below 900px the sidebar becomes a drawer opened from the top bar; Escape, the backdrop or following a link closes it.
- Animations are switched off when the system asks for reduced motion.
