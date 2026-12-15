# TokenTrim Design System — "The itemised receipt"

Concept: their AI bill, audited. Editorial warmth meets developer-tool
precision. Receipts, ledgers, and line items are the visual metaphor; the
results page reads like a beautiful audited invoice with savings crossed out
and replaced.

> Tailwind v4 note: there is no `tailwind.config.js`. Tokens are CSS
> variables in `src/app/globals.css`, mapped into the theme with
> `@theme inline` (the v4 equivalent of a config file). Utilities like
> `bg-paper`, `text-ink`, `border-line`, `font-display`, `rounded-card`
> come from that mapping.

## Colour

| Token         | Light     | Dark      | Use                                     |
| ------------- | --------- | --------- | --------------------------------------- |
| `--paper`     | `#F6F3EC` | `#0E0E0C` | Page background                         |
| `--ink`       | `#14130F` | `#F1EEE4` | Primary text                            |
| `--muted`     | `#6B675C` | `#A8A294` | Secondary text                          |
| `--line`      | `#E3DECF` | `#2C2B26` | Hairline borders                        |
| `--card`      | `#FFFDF8` | `#171713` | Card / receipt surface                  |
| `--lime`      | `#C6F432` | `#C6F432` | Savings **fill** only (dark text on it) |
| `--green`     | `#1F6B3A` | `#C6F432` | Savings **text**                        |
| `--vermilion` | `#E8452C` | `#FF6A4D` | "What you spend today" only             |

### Contrast (WCAG 2.1, computed)

| Pairing                             | Ratio   | Verdict                                     |
| ----------------------------------- | ------- | ------------------------------------------- |
| ink on paper (light)                | 16.77:1 | AAA                                         |
| muted on paper                      | 5.09:1  | AA                                          |
| green on paper                      | 5.88:1  | AA                                          |
| vermilion on paper                  | 3.56:1  | Large/bold text or paired with a label only |
| ink on lime                         | 14.50:1 | AAA                                         |
| lime on paper                       | 1.16:1  | **Never** as text on light                  |
| paper-white on ink-black (dark)     | 16.65:1 | AAA                                         |
| lime on ink-black                   | 15.08:1 | AAA (savings text in dark)                  |
| vermilion (brightened) on ink-black | 4.89:1  | AA                                          |

Rules: never lime small text on paper; never colour alone (strikethrough,
badges, and labels carry meaning too); vermilion never for errors alone —
pair with text.

## Type

| Role                    | Font             | Notes                                            |
| ----------------------- | ---------------- | ------------------------------------------------ |
| Display / giant numbers | Fraunces (serif) | Headlines, hero figures                          |
| UI                      | Inter Tight      | Body, controls                                   |
| Money / tokens          | JetBrains Mono   | `tabular-nums` via `.money`; digits never jitter |

Fluid scale with `clamp()` for display sizes in later phases; base 16px.
Loaded with `next/font/google`, `display: swap`.

## Spacing, radii, borders

- 4px spacing scale (Tailwind default steps).
- **Two radii only:** `--radius-card: 10px`, `--radius-control: 6px`.
- 1px hairline borders (`--line`) everywhere; no heavy shadows except
  dialog/drawer elevation.
- Paper grain: inline SVG noise at 3% opacity (`.paper-grain`).
- Perforated receipt edge: `.receipt-edge` CSS mask. Dotted leaders:
  `.leader`. Old cost: vermilion strikethrough; new cost: lime highlight.

## Motion

Purposeful, 150–400ms, ease-out `[0.22, 1, 0.36, 1]` or spring
(stiffness 320, damping 30). Shared config in `src/lib/motion`.
Stagger reveals, number tweens, layout animations. Everything respects
`prefers-reduced-motion` (CSS kill-switch in `globals.css` + `fadeOnly`
variant / `useReducedMotion` in components). No animation blocks interaction.

## Components (Phase 1 inventory)

`src/components/ui`: Button (primary lime / ink / outline / ghost, 44px
touch targets), Input, Textarea, Label, Slider (Radix), Badge (neutral /
savings / inferred / tier / cost), Card, ReceiptCard + ReceiptRow, Tooltip
(Radix), Dialog + Drawer (Radix, focus-trapped), SegmentedControl
(radio-group, arrow keys), Toaster (sonner, themed).
`src/components/shared`: ThemeToggle (animated sun/moon, localStorage,
OS-preference default, no FOUC), SkipLink.

Preview everything at `/design` in both themes.

## Accessibility

Semantic HTML, one `h1` per page, skip link, visible focus rings
(`--focus`), full keyboard operation, labels on every input, 44px minimum
touch targets, AA contrast per table above. Targets: Lighthouse mobile
Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95.

## Do / Don't

- Do: receipt metaphor, dotted leaders, mono money, honest empty states.
- Don't: purple/blue gradient hero, glassmorphism, emoji as icons,
  centered-everything SaaS layout, default shadcn look, lime text on paper,
  vermilion for anything except current spend.
