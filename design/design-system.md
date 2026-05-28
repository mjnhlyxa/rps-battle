# rps-battle — Design System

## Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--bg` | `#0F0F1A` | Page background |
| `--surface` | `#1A1A2E` | Cards, panels, modals |
| `--surface-hover` | `#252542` | Hover state for cards |
| `--border` | `#2D2D4A` | Subtle borders, dividers |
| `--primary` | `#FF6B35` | CTA buttons, active choices, winner glow |
| `--primary-hover` | `#FF8555` | Primary button hover |
| `--secondary` | `#4ECDC4` | Secondary actions, links |
| `--text-primary` | `#F0F0F5` | Main text |
| `--text-secondary` | `#8888AA` | Subdued text, labels |
| `--text-muted` | `#555577` | Placeholder, disabled |
| `--success` | `#4ADE80` | Win state, positive feedback |
| `--error` | `#F87171` | Lose state, errors |
| `--draw` | `#FBBF24` | Draw state, warning |
| `--rock` | `#EF4444` | Rock choice highlight |
| `--paper` | `#3B82F6` | Paper choice highlight |
| `--scissors` | `#A855F7` | Scissors choice highlight |

## Typography

| Token | Font | Usage |
|-------|------|-------|
| `--font-heading` | `'Outfit', sans-serif` | Headings, scores, big labels |
| `--font-body` | `'Inter', sans-serif` | Body text, buttons, UI labels |
| `--font-mono` | `'JetBrains Mono', monospace` | Room codes, timestamps |

### Size Scale
| Name | Size | Usage |
|------|------|-------|
| xs | 12px | Timestamps, badges |
| sm | 14px | Secondary labels, captions |
| base | 16px | Body text |
| lg | 18px | Primary button text |
| xl | 24px | Section headings |
| 2xl | 32px | Screen titles, room code |
| 3xl | 48px | Large game result text |

## Spacing

Base unit: 4px

| Token | Value |
|-------|-------|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-8` | 32px |
| `--space-10` | 40px |
| `--space-12` | 48px |
| `--space-16` | 64px |

## Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | 4px | Small badges, chips |
| `--radius-md` | 8px | Cards, inputs |
| `--radius-lg` | 12px | Modals, large cards |
| `--radius-xl` | 16px | Large game buttons |
| `--radius-full` | 9999px | Circular elements, toggle pills |

## Shadows

| Token | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 4px rgba(0,0,0,0.4)` | Subtle elevation |
| `--shadow-md` | `0 4px 16px rgba(0,0,0,0.5)` | Cards, panels |
| `--shadow-lg` | `0 8px 32px rgba(0,0,0,0.6)` | Modals, overlays |
| `--glow-primary` | `0 0 24px rgba(255,107,53,0.4)` | Winner glow, primary active |
| `--glow-success` | `0 0 20px rgba(74,222,128,0.3)` | Win state |
| `--glow-error` | `0 0 20px rgba(248,113,113,0.3)` | Lose state |

## Breakpoints

| Name | Width | Usage |
|------|-------|-------|
| mobile | < 640px | Primary target for gameplay |
| tablet | 640px – 1024px | Tablet / small desktop |
| desktop | > 1024px | Full desktop layout |

## Motion

| Token | Value | Usage |
|-------|-------|-------|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Standard transitions |
| `--ease-bounce` | `cubic-bezier(0.68, -0.55, 0.265, 1.55)` | Bounce animations (wins, round results) |
| `--duration-fast` | 150ms | Hover states |
| `--duration-normal` | 250ms | Standard transitions |
| `--duration-slow` | 400ms | Page transitions |
| `--duration-reveal` | 600ms | Round result reveal |

## RPS Choice Colors

Each choice has an associated color for easy identification:
- Rock: `--rock` (#EF4444) — red tint
- Paper: `--paper` (#3B82F6) — blue tint
- Scissors: `--scissors` (#A855F7) — purple tint

When a choice is selected, its color intensifies (glow effect).
