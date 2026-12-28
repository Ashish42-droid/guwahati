# Validation Page Overrides

> **PROJECT:** Spend It Right
> **Generated:** 2026-12-27 21:36:01
> **Page Type:** Dashboard / Data View

> ⚠️ **IMPORTANT:** Rules in this file **override** the Master file (`design-system/MASTER.md`).
> Only deviations from the Master are documented here. For all other rules, refer to the Master.

---

## Page-Specific Rules

### Layout Overrides

- **Max Width:** 1200px (standard)
- **Layout:** Full-width sections, centered content

### Spacing Overrides

- No overrides — use Master spacing

### Typography Overrides

- No overrides — use Master typography

### Color Overrides

- No overrides — use Master colors

### Component Overrides

- Avoid: Validate only on submit
- Avoid: Insert compact text or media without a layout strategy
- Avoid: Replace inline errors with a visual-only summary or move focus on every blur

---

## Page-Specific Components

- No unique components for this page

---

## Recommendations

- Effects: Minimal glow (text-shadow: 0 0 10px), dark-to-light transitions, low white emission, high readability, visible focus
- Forms: Validate on blur for most fields
- Layout: Reserve appropriate space or keep async states in a stable content-driven container
- Forms / Accessibility: Place it at the top of the form; move focus to its heading or container after failed submit; link each item to its invalid field; retain inline errors
