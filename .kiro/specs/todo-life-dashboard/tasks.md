# Implementation Plan: To-Do List Life Dashboard

## Overview

Build a single-page productivity dashboard using plain HTML, CSS, and vanilla JavaScript — no build tools, no frameworks. Implementation follows the module order defined in the design: Storage Layer → Greeting → Timer → Tasks → Quick Links → Theme → Init bootstrapper. All files are created incrementally and wired together in the final step.

## Tasks

- [x] 1. Create project file structure and HTML skeleton
  - Create `index.html` at project root with semantic HTML structure: `<html data-theme="light">`, `<head>` linking `css/style.css` and `js/app.js`, and `<body>` containing all widget sections
  - Add all required DOM elements with exact IDs: `#clock`, `#date-display`, `#greeting`, `#timer-display`, `#btn-start`, `#btn-stop`, `#btn-reset`, `#timer-complete-msg`, `#task-input`, `#btn-add-task`, `#task-error`, `#task-list`, `#btn-sort-az`, `#btn-sort-za`, `#btn-sort-status`, `#link-url-input`, `#link-label-input`, `#btn-add-link`, `#link-error`, `#quick-links-list`, `#btn-theme-toggle`
  - Create `css/style.css` as an empty file placeholder
  - Create `js/app.js` as an empty file placeholder with section comment headers
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [x] 2. Implement Storage Layer (`js/app.js` — Section 1)
  - [x] 2.1 Write the `storage` object with `get(key, fallback)` and `set(key, value)` methods
    - `get` must use `JSON.parse` inside a `try/catch`; return `fallback` on any error, null, or undefined
    - `set` must use `JSON.stringify` + `localStorage.setItem` inside a `try/catch`; fail silently on error
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 2.2 Write property test for storage round-trip (Property 12)
    - **Property 12: localStorage serialization round-trip**
    - **Validates: Requirements 7.1, 7.2, 7.4**
    - Use fast-check: generate arbitrary arrays of objects, call `storage.set` then `storage.get`, assert deep equality

  - [x] 2.3 Write property test for storage fallback on corrupt data (Property 13)
    - **Property 13: Storage fallback on corrupt data**
    - **Validates: Requirements 3.11, 5.7, 7.4**
    - Use fast-check: inject non-JSON strings directly into localStorage, call `storage.get`, assert fallback is returned without exception

- [x] 3. Implement Greeting Module (`js/app.js` — Section 2)
  - [x] 3.1 Write `getGreeting(hour)`, `formatTime(date)`, `formatDate(date)`, and `tickClock()` functions
    - `getGreeting`: map hour 5–11 → "Good Morning", 12–17 → "Good Afternoon", 18–20 → "Good Evening", 21–23 and 0–4 → "Good Night", NaN → "Hello!"
    - `formatTime`: return `HH:MM:SS` zero-padded string; return `"--:--:--"` if `date.getHours()` is NaN
    - `formatDate`: return locale long-weekday date string (e.g., `date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })`)
    - `tickClock`: create `new Date()`, update `#clock`, `#date-display`, and `#greeting` DOM elements
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

  - [-] 3.2 Write property test for greeting mapping exhaustiveness (Property 1)
    - **Property 1: Greeting mapping covers all hours**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    - Use fast-check `fc.integer({min: 0, max: 23})`: assert `getGreeting` returns one of the four valid strings for every integer in [0, 23]

  - [x] 3.3 Write property test for greeting NaN fallback (Property 2)
    - **Property 2: Greeting fallback on NaN input**
    - **Validates: Requirements 1.7**
    - Pass `NaN` directly to `getGreeting`; assert return value is `"Hello!"`. Pass a Date with NaN hours to `formatTime`; assert `"--:--:--"` is returned

- [x] 4. Implement Focus Timer Module (`js/app.js` — Section 3)
  - [x] 4.1 Write `timerState` object and `formatTimerDisplay(seconds)`, `startTimer()`, `stopTimer()`, `resetTimer()`, `tickTimer()`, `enterFocusMode()`, `exitFocusMode()` functions
    - `timerState`: `{ remainingSeconds: 1500, intervalId: null, isRunning: false }`
    - `formatTimerDisplay`: convert total seconds to `"MM:SS"` zero-padded string
    - `startTimer`: no-op if `remainingSeconds === 0` or `isRunning === true`; call `setInterval(tickTimer, 1000)`, set `isRunning = true`, disable `#btn-start`, then call `enterFocusMode()`
    - `stopTimer`: call `clearInterval`, set `isRunning = false`, enable `#btn-start`, then call `exitFocusMode()`
    - `resetTimer`: call `clearInterval`, set `remainingSeconds = 1500`, `isRunning = false`, update `#timer-display` to `"25:00"`, hide `#timer-complete-msg`, enable `#btn-start`, call `exitFocusMode()`
    - `tickTimer`: decrement `remainingSeconds`; update `#timer-display`; if `remainingSeconds === 0`, call `exitFocusMode()` then call `stopTimer()` and show `#timer-complete-msg`
    - `enterFocusMode`: call `document.documentElement.setAttribute('data-focus', 'active')`
    - `exitFocusMode`: call `document.documentElement.removeAttribute('data-focus')`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 10.1, 10.2, 10.3, 10.4, 10.5_

  - [-] 4.2 Write property test for focus mode attribute lifecycle (Property 14)
    - **Property 14: Focus mode attribute lifecycle matches timer state**
    - **Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5**
    - Simulate sequences of startTimer / stopTimer / resetTimer calls; assert `data-focus` attribute is present iff `timerState.isRunning === true`

- [x] 5. Checkpoint — Storage, Greeting, and Timer
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement Task Module (`js/app.js` — Section 4)
  - [x] 6.1 Write `validateDescription(description)` and `isDuplicate(description, tasks)` pure functions
    - `validateDescription`: return `{ ok: false, error: "..." }` for empty/whitespace-only strings and strings longer than 500 chars; otherwise `{ ok: true }`
    - `isDuplicate`: return `true` if any incomplete task in the array has a trimmed, lowercased description equal to the input's trimmed, lowercased form
    - _Requirements: 3.2, 3.3, 3.12_

  - [x] 6.2 Write property test for whitespace/empty description rejection (Property 4)
    - **Property 4: Whitespace-only and empty task descriptions are rejected**
    - **Validates: Requirements 3.3, 3.6**
    - Use fast-check `fc.stringMatching(/^\s*$/)`: assert `validateDescription` returns `{ ok: false }` for all whitespace-only inputs

  - [-] 6.3 Write property test for case-insensitive duplicate detection (Property 5)
    - **Property 5: Duplicate detection is case-insensitive and targets only incomplete tasks**
    - **Validates: Requirements 3.2**
    - Generate arbitrary task lists with a known incomplete task; assert adding same description (varied case) is rejected; assert adding same description when task is completed is accepted

  - [x] 6.4 Write `loadTasks()`, `saveTasks()`, `addTask(description)`, `editTask(id, newDescription)`, `toggleTask(id)`, `deleteTask(id)` functions
    - `loadTasks`: call `storage.get("tasks", [])`, return the result
    - `saveTasks`: call `storage.set("tasks", tasks)` where `tasks` is the current in-memory array
    - `addTask`: validate description, check duplicate, generate id via `crypto.randomUUID()` or `Date.now().toString()`, push to array, call `saveTasks`, call `renderTasks`
    - `editTask`: validate new description, update matching task in array, call `saveTasks`, call `renderTasks`
    - `toggleTask`: flip `completed` on matching task, call `saveTasks`, call `renderTasks`
    - `deleteTask`: remove task by id, call `saveTasks`, call `renderTasks`
    - _Requirements: 3.1, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11_

  - [-] 6.5 Write property test for task addition round-trip persistence (Property 3)
    - **Property 3: Task addition round-trip persistence**
    - **Validates: Requirements 3.1, 7.1**
    - Use fast-check with valid description strings: call `addTask`, then `loadTasks`, assert the task appears in the list with matching trimmed description

  - [x] 6.6 Write `sortTasks(mode)` and `renderTasks()` functions
    - `sortTasks('az')`: sort by `description.toLowerCase()` ascending, ties by ascending `createdAt`; call `saveTasks`, call `renderTasks`
    - `sortTasks('za')`: sort by `description.toLowerCase()` descending, ties by ascending `createdAt`; call `saveTasks`, call `renderTasks`
    - `sortTasks('status')`: incomplete tasks first, completed tasks last; within each group sort by ascending `createdAt`; call `saveTasks`, call `renderTasks`
    - `renderTasks`: clear `#task-list`, create an `<li>` per task with toggle button (strikethrough when completed), edit button, delete button, and inline error span; wire click handlers
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [-] 6.7 Write property test for sort A–Z ordering (Property 6)
    - **Property 6: Sort A–Z produces a non-decreasing order**
    - **Validates: Requirements 4.1, 4.6**
    - Use fast-check to generate arbitrary task arrays; assert every adjacent pair satisfies `tᵢ.description.toLowerCase() <= tᵢ₊₁.description.toLowerCase()` after `sortTasks('az')`

  - [-] 6.8 Write property test for sort Z–A ordering (Property 7)
    - **Property 7: Sort Z–A produces a non-increasing order**
    - **Validates: Requirements 4.2, 4.6**
    - Use fast-check to generate arbitrary task arrays; assert every adjacent pair satisfies `tᵢ.description.toLowerCase() >= tᵢ₊₁.description.toLowerCase()` after `sortTasks('za')`

  - [-] 6.9 Write property test for sort by status (Property 8)
    - **Property 8: Sort by status places all incomplete tasks before completed tasks**
    - **Validates: Requirements 4.3**
    - Use fast-check; after `sortTasks('status')`, assert no completed task appears before any incomplete task

  - [-] 6.10 Write property test for sort permutation invariant (Property 9)
    - **Property 9: Sort preserves all tasks (no loss or duplication)**
    - **Validates: Requirements 4.1, 4.2, 4.3**
    - For all three sort modes: assert the output task IDs form the same set as the input task IDs, and lengths match

- [x] 7. Implement Quick Links Module (`js/app.js` — Section 5)
  - [x] 7.1 Write `isValidUrl(url)`, `addQuickLink(url, label)`, `deleteQuickLink(id)`, `loadQuickLinks()`, `saveQuickLinks()`, and `renderQuickLinks()` functions
    - `isValidUrl`: return `true` iff `url.startsWith('http://')` or `url.startsWith('https://')`
    - `addQuickLink`: validate URL, enforce label max 50 chars, fall back label to url if empty/whitespace, generate id, push to array, call `saveQuickLinks`, call `renderQuickLinks`
    - `deleteQuickLink`: remove by id, call `saveQuickLinks`, call `renderQuickLinks`
    - `loadQuickLinks`: call `storage.get("quickLinks", [])`, return result
    - `saveQuickLinks`: call `storage.set("quickLinks", quickLinks)`
    - `renderQuickLinks`: clear `#quick-links-list`, render each link as a button (`target="_blank"`) plus a delete button
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [-] 7.2 Write property test for URL validation (Property 10)
    - **Property 10: URL validation accepts only http:// and https:// prefixes**
    - **Validates: Requirements 5.2**
    - Use fast-check `fc.string()`: assert `isValidUrl` returns `true` if and only if the string starts with `"http://"` or `"https://"`

  - [-] 7.3 Write property test for quick link label fallback (Property 11)
    - **Property 11: Quick link label fallback**
    - **Validates: Requirements 5.1**
    - Use fast-check with valid URLs and whitespace-only label strings; assert the stored Quick Link has `label` equal to the URL string

- [x] 8. Checkpoint — Task Module and Quick Links Module
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Implement Theme Module (`js/app.js` — Section 6)
  - [x] 9.1 Write `loadTheme()`, `saveTheme(theme)`, `applyTheme(theme)`, and `toggleTheme()` functions
    - `loadTheme`: call `storage.get("theme", "light")`; return the value if it is `"light"` or `"dark"`, otherwise return `"light"`
    - `saveTheme`: call `storage.set("theme", theme)`
    - `applyTheme`: set `document.documentElement.setAttribute('data-theme', theme)` synchronously (must complete within 100 ms)
    - `toggleTheme`: read current theme from `<html data-theme>`, compute new theme, call `applyTheme`, call `saveTheme`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 10. Implement CSS styles (`css/style.css`)
  - [x] 10.1 Write base layout and widget styles
    - Define CSS custom properties (variables) for color tokens under `:root` for light theme
    - Define overrides under `[data-theme="dark"]` for dark theme color tokens
    - Define `[data-focus="active"]` selector that overrides CSS custom properties with purple palette tokens: `--bg-primary: #1a0033`, `--bg-secondary: #2d0057`, `--text-primary: #e8d5ff`, `--text-secondary: #b39ddb`, `--accent: #9c27b0`, `--border: #6a1b9a`; these rules MUST have higher CSS specificity than `[data-theme="light"]` and `[data-theme="dark"]` rules so the focus palette wins when both attributes are present
    - Add `transition: background-color 0.5s ease, color 0.5s ease` to `body` and major widget container elements so the color shift animates smoothly — no JavaScript animation loops; all color changes driven purely by attribute toggling
    - Style all four widget sections with responsive layout (flexbox or grid)
    - Style `#task-list` items: strikethrough via `text-decoration: line-through` applied when task has a `completed` CSS class
    - Style `#timer-complete-msg` with `display: none` by default; toggled to visible by JS
    - Style `#btn-theme-toggle`, sort buttons, add buttons, and delete buttons
    - Style inline error elements (`#task-error`, `#link-error`) for visibility
    - _Requirements: 3.7, 6.2, 8.2, 9.1, 9.3, 10.6, 10.7_

- [x] 11. Implement Init bootstrapper (`js/app.js` — Section 7)
  - [x] 11.1 Write the `DOMContentLoaded` init function that wires all modules together
    - Apply saved theme via `applyTheme(loadTheme())` as the very first operation
    - Load and render tasks: `renderTasks()` using `loadTasks()`
    - Load and render quick links: `renderQuickLinks()` using `loadQuickLinks()`
    - Start clock: call `tickClock()` immediately, then `setInterval(tickClock, 1000)`
    - Initialize timer display to `"25:00"` via `formatTimerDisplay(1500)` and set into `#timer-display`
    - Wire event listeners: `#btn-add-task`, `#btn-sort-az`, `#btn-sort-za`, `#btn-sort-status`, `#btn-add-link`, `#btn-start`, `#btn-stop`, `#btn-reset`, `#btn-theme-toggle`
    - _Requirements: 1.1, 2.1, 3.10, 4.4, 5.6, 6.4, 6.5, 8.4_

- [x] 12. Final checkpoint — Verify full integration
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests target pure logic functions only (no DOM dependency); use fast-check loaded from CDN in a separate `test/index.html` or in a Node.js script
- Each task references specific requirements for traceability
- Timer state is intentionally not persisted — it resets on every page load (by design)
- The `data-theme` attribute on `<html>` must be set before any paint to avoid flash of unstyled content; `applyTheme` in init must be the first call
- All `crypto.randomUUID()` calls should fall back to `Date.now().toString() + Math.random()` for older browsers

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1"] },
    { "id": 1, "tasks": ["2.2", "2.3", "3.1", "6.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "4.1", "4.2", "6.2", "6.3"] },
    { "id": 3, "tasks": ["6.4", "7.1", "9.1"] },
    { "id": 4, "tasks": ["6.5", "6.6", "7.2", "7.3"] },
    { "id": 5, "tasks": ["6.7", "6.8", "6.9", "6.10", "10.1"] },
    { "id": 6, "tasks": ["11.1"] }
  ]
}
```
