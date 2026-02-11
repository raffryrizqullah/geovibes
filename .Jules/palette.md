## 2024-05-23 - Transforming Button Nav to ARIA Tabs
**Learning:** This app uses `<button>` elements for navigation without `role="tab"`. Simply adding ARIA roles (`tablist`, `tab`, `tabpanel`) and managing `aria-selected` state provided significant accessibility benefits without changing visual CSS or structure.
**Action:** Scan for other button groups that function as tabs and apply the same pattern.
