# ConnectX Responsive & Performance Audit (`RESPONSIVE_AUDIT.md`)

## 1. Audited Issues & Fixes

| Screen / Component | Widths Affected | Issue | Severity | Fix Applied |
|---|---|---|---|---|
| `client/index.html` | All mobile | `maximum-scale=1.0, user-scalable=no` blocked pinch-zoom | High | Removed zoom restrictions; kept `width=device-width, initial-scale=1.0, viewport-fit=cover` |
| `SettingsModal.jsx` | `< 768px` (e.g. 390px) | Fixed `w-48` sidebar + missing `min-w-0` squeezed content to ~118px, clipping headings & wrapping 1 word/line | Critical | Added single-pane mobile drill-down list with back button, browser history support, `min-w-0`, and `md:w-64` two-pane on `>= 768px` |
| All 20 Modals (`client/src/components/modals/*.jsx`) | `< 768px` | Heavy `backdrop-blur-*` on mobile overlays & `85vh` instead of `85dvh` | High | Switched to `md:backdrop-blur-sm` (solid semi-transparent fallback on phones) and `dvh` heights |
| `client/src/index.css` | Touch / iOS | Custom scrollbar took layout space on mobile; inputs < 16px triggered iOS Safari auto-zoom; tap delay on buttons | High | Hid custom scrollbars on `pointer: coarse`, set `16px` input font-size `< 768px`, added `touch-action: manipulation`, safe-area helpers, and `prefers-reduced-motion` |
| `MediaPickerPanel.jsx` | `320px–479px` | Fixed `w-[95vw]` popover could clip on narrow screens | Medium | Converted to full-width bottom sheet on phones (`fixed inset-x-2 bottom-20`) and `440px` popover on `>= 640px` |
| `ChatPage.jsx` | `320px–2560px` | Uncapped width on `1920px+` monitors; missing `min-w-0` on main chat column | Medium | Capped app container at `max-w-[1600px] mx-auto` with `min-w-0` on main column |
| `MessageBubble.jsx` | `320px` & `1920px+` | Long unbroken URLs/text could overflow; bubbles stretched on wide screens | Medium | Added `min-w-0 break-anywhere` and capped width at `max-w-[85%] sm:max-w-[75%] lg:max-w-[560px]` |
| `Composer.jsx` & `MessageList.jsx` | Mobile browsers | Pull-to-refresh conflict and keyboard covering composer | Medium | Added `overscroll-y-contain` on `MessageList` and `visualViewport` resize scroll-into-view in `Composer` |
| `App.jsx` & `firebase.json` | All devices | Single large JS bundle; missing explicit cache headers for `index.html` and `sw.js` | High | Added route-level `React.lazy` code splitting and `firebase.json` cache headers (`no-cache` for `index.html` & `sw.js`, 1-year immutable for `/assets/**`) |

---

## 2. Automated Audit Tool

Run the Playwright responsive audit against a running client (`npm --prefix client run dev`):

```bash
npm --prefix client run audit:responsive
```

Configured viewport test set (`client/scripts/responsive-audit.mjs`):
`320×568`, `360×800`, `375×667`, `390×844`, `412×915`, `480×800`, `844×390`, `768×1024`, `1024×768`, `1024×1366`, `1280×720`, `1366×768`, `1440×900`, `1920×1080`, `2560×1440`.

---

## 3. Real-Device Verification Checklist

- [ ] **iPhone (Safari):** Open Settings, tap a section, verify back arrow and swipe/browser back return to the section list. Focus a chat input and verify Safari does not zoom in.
- [ ] **Android (Chrome):** Rotate from portrait (`360×800`) to landscape (`844×390`) inside a chat and verify the composer stays above the keyboard.
- [ ] **Tablet (`768×1024` / `1024×1366`):** Verify two-pane Settings and sidebar + chat layout without horizontal scrolling.
- [ ] **Laptop (`1280×720`, `1440×900`):** Zoom browser to `80%`, `150%`, and `200%` and verify no clipped text or overlapping cards.
- [ ] **Large monitor (`1920×1080+`):** Verify the app centers cleanly within `1600px` max width.
