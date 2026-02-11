## 2024-05-23 - Transforming Button Nav to ARIA Tabs
**Learning:** This app uses `<button>` elements for navigation without `role="tab"`. Simply adding ARIA roles (`tablist`, `tab`, `tabpanel`) and managing `aria-selected` state provided significant accessibility benefits without changing visual CSS or structure.
**Action:** Scan for other button groups that function as tabs and apply the same pattern.

## 2026-02-11 - Toast Notifications Need ARIA Live Regions
**Learning:** Toast notifications that visually appear/disappear are completely missed by screen readers unless they use `aria-live` regions. The app had a toast system with `opacity` transitions but no ARIA attributes, making success/error messages invisible to assistive tech users.

**Action:** Always add `role="status"`, `aria-live="polite"`, and `aria-atomic="true"` to toast containers. Clear content after hiding to prevent old messages from being re-announced.

**Pattern:**
```html
<div id="toast" role="status" aria-live="polite" aria-atomic="true"></div>
```

**Key differences:**
- `aria-live="polite"` - announces after current speech finishes (non-intrusive)
- `aria-live="assertive"` - interrupts immediately (for critical errors only)
- `aria-atomic="true"` - reads entire content as one unit
- Clear text after hiding to prevent stale announcements
