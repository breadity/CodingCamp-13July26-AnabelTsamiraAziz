# Design Document: To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a single-page, client-side web application built entirely with HTML, CSS, and vanilla JavaScript. It delivers four integrated productivity widgets — a live Greeting Widget, a Pomodoro-style Focus Timer, a persistent Task Manager with sorting, and a Quick Link Launcher — all within a single browser tab with zero network dependency.

All state is persisted through the browser's `localStorage` API. The application works over the `file://` protocol, requires no build step, and has no external dependencies. The architecture follows a strict single-HTML-file, single-CSS-file, single-JS-file constraint.

### Design Goals

- **Simplicity**: No frameworks, no bundlers, no transpilation. Plain DOM manipulation.
- **Reliability**: Safe fallbacks for all localStorage reads; no unhandled exceptions.
- **Performance**: Initial render under 2 seconds; UI responses under 100 ms.
- **Correctness**: Pure logic functions (greeting mapping, sorting, validation) are cleanly separated from DOM side-effects to enable testing.

---

## Architecture

The application uses a layered architecture within a single JavaScript file:

```
┌───────────────────────────────────────────────┐
│                  index.html                    │
│  (DOM structure + links to css/ and js/)       │
└───────────────────────────────────────────────┘
                        │
          ┌─────────────┴────────────┐
          │                          │
   css/style.css               js/app.js
   (all visual styles,    (all application logic,
    light/dark themes)     DOM event wiring)
```

### Module Organisation within `js/app.js`

The single JS file is organized into cohesive logical sections, each clearly delimited by comments:

```
js/app.js
├── 1. Storage Layer       — safe localStorage read/write helpers
├── 2. Greeting Module     — time-to-greeting mapping, clock tick
├── 3. Timer Module        — countdown state machine + focus mode helpers
├── 4. Task Module         — CRUD, deduplication, sorting
├── 5. Quick Links Module  — URL validation, link CRUD
├── 6. Theme Module        — toggle, persistence
└── 7. Init                — DOMContentLoaded bootstrapper
```

### Data Flow

```
User Interaction
      │
      ▼
DOM Event Handler (js/app.js)
      │
      ├─► Pure Logic Function (validate / transform / sort)
      │         │
      │         ▼
      │   Updated State Object
      │         │
      ├─► Storage Layer (localStorage.setItem)
      │
      └─► Render Function (update DOM)
```

---

## Components and Interfaces

### 1. Greeting Widget

**Responsibility**: Display live clock, date, and time-of-day greeting.

**DOM Elements**:
- `#clock` — displays HH:MM:SS
- `#date-display` — displays locale-formatted date
- `#greeting` — displays contextual greeting text

**Internal Functions**:
```javascript
// Returns greeting string for a given hour (0–23)
getGreeting(hour: number): string

// Returns formatted HH:MM:SS from a Date object; "--:--:--" on NaN
formatTime(date: Date): string

// Returns locale date string; handles NaN gracefully
formatDate(date: Date): string

// Called every 1000ms via setInterval
tickClock(): void
```

**Greeting Mapping**:
| Hour Range | Message |
|---|---|
| 05–11 | "Good Morning!" |
| 12–17 | "Good Afternoon!" |
| 18–20 | "Good Evening!" |
| 21–23, 0–4 | "Good Night!" |
| NaN | "Hello!" |

---

### 2. Focus Timer

**Responsibility**: Manage a 25-minute countdown with Start/Stop/Reset controls.

**DOM Elements**:
- `#timer-display` — MM:SS display
- `#btn-start` — starts/resumes countdown
- `#btn-stop` — pauses countdown
- `#btn-reset` — resets to 25:00
- `#timer-complete-msg` — completion message (hidden until 00:00)

**State**:
```javascript
timerState = {
  remainingSeconds: number,  // 0–1500
  intervalId: number | null, // setInterval handle
  isRunning: boolean
}
```

**Internal Functions**:
```javascript
startTimer(): void         // calls enterFocusMode()
stopTimer(): void          // calls exitFocusMode()
resetTimer(): void         // calls exitFocusMode()
tickTimer(): void          // decrements remainingSeconds, updates DOM; calls exitFocusMode() when reaching 00:00
formatTimerDisplay(seconds: number): string  // "MM:SS"
enterFocusMode(): void     // adds data-focus="active" to <html>
exitFocusMode(): void      // removes data-focus attribute from <html>
```

**State Machine**:
```
IDLE (25:00) ──[Start]──► RUNNING  [enterFocusMode]
RUNNING ──[Stop]──► PAUSED          [exitFocusMode]
RUNNING ──[reaches 0]──► COMPLETE   [exitFocusMode]
PAUSED ──[Start]──► RUNNING         [enterFocusMode]
PAUSED ──[Reset]──► IDLE            [exitFocusMode]
RUNNING ──[Reset]──► IDLE           [exitFocusMode]
COMPLETE ──[Reset]──► IDLE
```

---

### 3. Task Module

**Responsibility**: Add, edit, complete-toggle, delete, and sort tasks with full localStorage persistence.

**DOM Elements**:
- `#task-input` — new task text input
- `#btn-add-task` — submit new task
- `#task-error` — inline validation error display
- `#task-list` — `<ul>` containing rendered task items
- `#btn-sort-az`, `#btn-sort-za`, `#btn-sort-status` — sort controls

**Task Object Shape**:
```javascript
{
  id: string,           // crypto.randomUUID() or Date.now().toString()
  description: string,  // trimmed, max 500 chars
  completed: boolean,   // default false
  createdAt: number     // Date.now() at creation time
}
```

**Internal Functions**:
```javascript
addTask(description: string): { ok: boolean, error?: string }
editTask(id: string, newDescription: string): { ok: boolean, error?: string }
toggleTask(id: string): void
deleteTask(id: string): void
sortTasks(mode: 'az' | 'za' | 'status'): void
isDuplicate(description: string, tasks: Task[]): boolean
validateDescription(description: string): { ok: boolean, error?: string }
renderTasks(): void
saveTasks(): void
loadTasks(): Task[]
```

**Duplicate Detection**: Case-insensitive comparison of trimmed descriptions, checked only against incomplete tasks.

---

### 4. Quick Links Module

**Responsibility**: Save, display, open, and delete named URL shortcuts.

**DOM Elements**:
- `#link-url-input` — URL input field
- `#link-label-input` — optional label input (max 50 chars)
- `#btn-add-link` — submit new quick link
- `#link-error` — inline validation error
- `#quick-links-list` — container for rendered link buttons + delete controls

**Quick Link Object Shape**:
```javascript
{
  id: string,    // unique identifier
  url: string,   // must start with http:// or https://
  label: string  // provided label or url as fallback
}
```

**Internal Functions**:
```javascript
addQuickLink(url: string, label: string): { ok: boolean, error?: string }
deleteQuickLink(id: string): void
isValidUrl(url: string): boolean  // checks http:// or https:// prefix
renderQuickLinks(): void
saveQuickLinks(): void
loadQuickLinks(): QuickLink[]
```

---

### 5. Theme Module

**Responsibility**: Toggle and persist the light/dark visual theme.

**DOM Elements**:
- `#btn-theme-toggle` — activates theme switch
- `<html>` root element — receives `data-theme="dark"` or `data-theme="light"` attribute

**Internal Functions**:
```javascript
toggleTheme(): void
applyTheme(theme: 'light' | 'dark'): void  // sets attribute on <html> within 100ms
saveTheme(theme: string): void
loadTheme(): 'light' | 'dark'
```

---

### 6. Focus Mode Module (part of Timer Module)

**Responsibility**: Apply and remove the purple focus palette by toggling a `data-focus` attribute on the `<html>` root element. The visual transition is handled entirely by CSS.

**DOM Target**:
- `<html>` root element — receives `data-focus="active"` while the timer is running

**Internal Functions**:
```javascript
enterFocusMode(): void
// Sets document.documentElement.setAttribute('data-focus', 'active')
// Called by startTimer() — adds purple palette override via CSS

exitFocusMode(): void
// Calls document.documentElement.removeAttribute('data-focus')
// Called by stopTimer(), resetTimer(), and tickTimer() when reaching 00:00
```

**Interaction with Theme Module**:
- `data-focus="active"` and `data-theme` are independent attributes on `<html>`
- Focus mode CSS rules have higher specificity than theme rules, so focus palette wins when both are present
- When the user toggles theme during focus mode, `data-theme` updates and persists to localStorage, but `data-focus="active"` remains — the purple palette stays active
- When focus ends, the restored `data-theme` value determines the displayed theme

---

### 7. Storage Layer

**Responsibility**: Provide safe, centralized read/write access to localStorage with graceful fallback.

```javascript
storage = {
  get(key: string, fallback: any): any,  // JSON.parse with try/catch
  set(key: string, value: any): void     // JSON.stringify + setItem
}
```

**Keys**:
| Key | Type | Fallback |
|---|---|---|
| `"tasks"` | `Task[]` | `[]` |
| `"quickLinks"` | `QuickLink[]` | `[]` |
| `"theme"` | `string` | `"light"` |

---

## CSS Implementation Notes

### Focus Mode Palette

**Focus Mode Palette**:
- Defined under `[data-focus="active"]` selector (overrides both light and dark theme tokens)
- Color tokens to override:
  - `--bg-primary`: deep purple (e.g., `#1a0033`)
  - `--bg-secondary`: medium purple (e.g., `#2d0057`)
  - `--text-primary`: light lavender (e.g., `#e8d5ff`)
  - `--text-secondary`: muted lavender (e.g., `#b39ddb`)
  - `--accent`: bright purple (e.g., `#9c27b0`)
  - `--border`: purple-tinted border (e.g., `#6a1b9a`)
- CSS `transition` of `background-color 0.5s ease, color 0.5s ease` applied to the `body` and major widget containers
- No JavaScript animation loops — all color changes driven by attribute toggling

---

## Data Models

### Task

```javascript
/**
 * @typedef {Object} Task
 * @property {string}  id          - Unique identifier (UUID or timestamp string)
 * @property {string}  description - Trimmed task text, 1–500 characters
 * @property {boolean} completed   - false = incomplete, true = complete
 * @property {number}  createdAt   - Unix timestamp (ms) at creation
 */
```

**Constraints**:
- `description` must be non-empty after trimming
- `description` max length: 500 characters
- Duplicate detection: `description.trim().toLowerCase()` must be unique among incomplete tasks
- `createdAt` is immutable after creation — used as sort tiebreaker

### QuickLink

```javascript
/**
 * @typedef {Object} QuickLink
 * @property {string} id    - Unique identifier
 * @property {string} url   - Absolute URL starting with http:// or https://
 * @property {string} label - Display text (1–50 chars); defaults to url if empty
 */
```

**Constraints**:
- `url` must match `/^https?:\/\//`
- `label` max length: 50 characters
- If label is empty/whitespace, use `url` as label

### Theme

```javascript
// "light" | "dark"
// Stored as a plain string under localStorage key "theme"
// Default: "light"
```

### Timer State (in-memory only, not persisted)

```javascript
/**
 * @typedef {Object} TimerState
 * @property {number}      remainingSeconds - 0 to 1500 (25 * 60)
 * @property {number|null} intervalId       - setInterval handle; null when stopped
 * @property {boolean}     isRunning        - true while countdown is active
 */
```

### localStorage Serialization

All persistent data is stored as JSON strings:

```javascript
// "tasks" key
JSON.stringify(Task[])   // array of Task objects

// "quickLinks" key
JSON.stringify(QuickLink[])  // array of QuickLink objects

// "theme" key
JSON.stringify("light")  // or "dark" — stored as JSON string
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting mapping covers all hours

*For any* integer hour in [0, 23], `getGreeting(hour)` SHALL return exactly one of "Good Morning", "Good Afternoon", "Good Evening", or "Good Night", and the mapping SHALL be exhaustive with no hour returning an undefined or fallback value.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Greeting fallback on NaN input

*For any* `Date` object whose `getHours()` returns `NaN`, `getGreeting` SHALL return "Hello!" and `formatTime` SHALL return "--:--:--".

**Validates: Requirements 1.7**

---

### Property 3: Task addition round-trip persistence

*For any* valid task description (non-empty, non-whitespace-only, ≤ 500 characters), calling `addTask(description)` and then `loadTasks()` SHALL produce a task list that contains a task whose trimmed description equals the trimmed input description.

**Validates: Requirements 3.1, 7.1**

---

### Property 4: Whitespace-only and empty task descriptions are rejected

*For any* string composed entirely of whitespace characters (including the empty string), `validateDescription(description)` SHALL return `{ ok: false }`, and calling `addTask` or `editTask` with such a string SHALL leave the task list unchanged.

**Validates: Requirements 3.3, 3.6**

---

### Property 5: Duplicate detection is case-insensitive and targets only incomplete tasks

*For any* task list containing an incomplete task with description D, attempting to add a new task whose trimmed, lowercased description equals `D.trim().toLowerCase()` SHALL be rejected. Attempting to add a task with the same description when the matching task is completed SHALL be accepted.

**Validates: Requirements 3.2**

---

### Property 6: Sort A–Z produces a non-decreasing order

*For any* task list, after calling `sortTasks('az')`, for every adjacent pair of tasks (tᵢ, tᵢ₊₁) in the result, `tᵢ.description.toLowerCase() ≤ tᵢ₊₁.description.toLowerCase()`. Ties SHALL be broken by ascending `createdAt`.

**Validates: Requirements 4.1, 4.6**

---

### Property 7: Sort Z–A produces a non-increasing order

*For any* task list, after calling `sortTasks('za')`, for every adjacent pair (tᵢ, tᵢ₊₁), `tᵢ.description.toLowerCase() ≥ tᵢ₊₁.description.toLowerCase()`. Ties SHALL be broken by ascending `createdAt`.

**Validates: Requirements 4.2, 4.6**

---

### Property 8: Sort by status places all incomplete tasks before completed tasks

*For any* task list, after calling `sortTasks('status')`, every incomplete task (completed = false) SHALL appear before every completed task (completed = true), and within each group the original creation order (ascending `createdAt`) SHALL be preserved.

**Validates: Requirements 4.3**

---

### Property 9: Sort preserves all tasks (no loss or duplication)

*For any* task list and any sort mode, calling `sortTasks` SHALL produce a result that is a permutation of the original list — same set of task IDs, same count.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 10: URL validation accepts only http:// and https:// prefixes

*For any* string, `isValidUrl(url)` SHALL return `true` if and only if the string starts with `"http://"` or `"https://"`, and SHALL return `false` for all other inputs including empty strings, relative paths, and `ftp://` URLs.

**Validates: Requirements 5.2**

---

### Property 11: Quick link label fallback

*For any* valid URL and empty-or-whitespace label, `addQuickLink(url, label)` SHALL store the Quick Link with `label` set to the provided URL string.

**Validates: Requirements 5.1**

---

### Property 12: localStorage serialization round-trip

*For any* array of Tasks or QuickLinks, calling `storage.set(key, value)` followed by `storage.get(key, fallback)` SHALL return a value deeply equal to the original array.

**Validates: Requirements 7.1, 7.2, 7.4**

---

### Property 13: Storage fallback on corrupt data

*For any* localStorage key whose stored value is not valid JSON, `storage.get(key, fallback)` SHALL return the provided fallback value without throwing an exception.

**Validates: Requirements 3.11, 5.7, 7.4**

---

### Property 14: Focus mode attribute lifecycle matches timer state

*For any* sequence of startTimer / stopTimer / resetTimer calls, the `data-focus` attribute on `<html>` SHALL be present (`"active"`) if and only if `timerState.isRunning === true`. When the timer transitions out of the RUNNING state for any reason (Stop, Reset, or reaching 00:00), `data-focus` SHALL be absent.

**Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5**

---

## Error Handling

### localStorage Unavailability

All `localStorage.getItem` and `localStorage.setItem` calls are wrapped in `try/catch`. On failure, reads return the configured fallback value; writes fail silently (the UI still updates, data is just not persisted for that session).

### Invalid User Input

Each module exposes a `validate*` or operation function that returns `{ ok: boolean, error?: string }`. The DOM layer checks `ok` before rendering and displays the `error` string in the nearest inline error element. Error messages are cleared on the next valid submission.

### Date/Clock Errors

`tickClock()` wraps `new Date()` usage defensively. If `getHours()` returns `NaN`, the greeting falls back to "Hello!" and the clock displays "--:--:--" rather than propagating the error.

### Timer Edge Cases

- Calling `startTimer()` when `remainingSeconds === 0` is a no-op (Start button is disabled at 00:00).
- `resetTimer()` calls `clearInterval` with the stored handle regardless of running state — safe to call in any state.
- Timer state is purely in-memory and is not persisted to localStorage (intentional — the timer resets on page reload).

### Description Length Enforcement

Task descriptions exceeding 500 characters are caught in `validateDescription` before any state mutation. The UI input field may also carry a `maxlength="500"` attribute as a defense-in-depth measure, though the JS validation is the authoritative gate.

---

## Testing Strategy

This project has a **no-build-tools, no-framework** constraint. The testing strategy is therefore split into:

1. **Manual / Browser-based integration tests** — primary verification method given the constraint.
2. **Pure-logic unit tests** — for the isolated pure functions that have no DOM or localStorage dependency.
3. **Property-based tests** — for the pure logic functions where universal properties hold.

### Applicable Testing Environments

Because the project uses vanilla JS with no module system, property-based and unit tests target the pure logic functions extracted into testable form. A lightweight test runner such as [fast-check](https://fast-check.dev/) can be used in a Node.js context for the pure functions. Alternatively, the test code itself can be loaded via a separate `test/` HTML page that imports fast-check from a CDN.

### Unit Tests (Example-Based)

Cover specific scenarios and edge cases:

| Test | Covers |
|---|---|
| `getGreeting(5)` returns "Good Morning" | Req 1.3 |
| `getGreeting(12)` returns "Good Afternoon" | Req 1.4 |
| `getGreeting(21)` returns "Good Night" | Req 1.6 |
| `formatTime(NaN date)` returns "--:--:--" | Req 1.7 |
| `validateDescription("")` returns error | Req 3.3 |
| `validateDescription("   ")` returns error | Req 3.3 |
| `validateDescription("a".repeat(501))` returns error | Req 3.12 |
| `isValidUrl("ftp://x.com")` returns false | Req 5.2 |
| `isValidUrl("https://x.com")` returns true | Req 5.2 |
| Timer at 00:00: Start is no-op | Req 2.8 |
| `storage.get` on corrupt JSON returns fallback | Req 7.4 |

### Property-Based Tests

Using **fast-check** with a minimum of **100 iterations** per property test. Each test is tagged with a comment referencing its design property:

```
// Feature: todo-life-dashboard, Property 1: Greeting mapping covers all hours
```

| Property | Test Description |
|---|---|
| Property 1 | `fc.integer({min:0, max:23})` → `getGreeting` returns one of the four valid strings |
| Property 3 | `fc.string()` (valid) → add then load round-trips description |
| Property 4 | `fc.string()` (whitespace-only) → `validateDescription` returns `{ ok: false }` |
| Property 5 | Arbitrary task list with known incomplete task → duplicate rejected, completed task not blocked |
| Property 6 | Arbitrary task array → `sortTasks('az')` produces non-decreasing order |
| Property 7 | Arbitrary task array → `sortTasks('za')` produces non-increasing order |
| Property 8 | Arbitrary task array → `sortTasks('status')` puts all incomplete before completed |
| Property 9 | Any sort mode → output is a permutation of input |
| Property 10 | `fc.string()` → `isValidUrl` returns true iff starts with `http://` or `https://` |
| Property 12 | Arbitrary Task/QuickLink arrays → `storage.set` then `storage.get` round-trips |
| Property 13 | Corrupt JSON string in localStorage → `storage.get` returns fallback, no exception |
| Property 14 | Any sequence of startTimer/stopTimer/resetTimer → `data-focus` present iff `isRunning === true` |

### Integration / Manual Tests

Run in a real browser via `file://` protocol:

- All four widgets render correctly on fresh load (no prior localStorage data)
- Task, Quick Link, and Theme data survive a page refresh
- Timer: Start → Stop → Resume → Reset cycle works correctly
- Completion message appears at 00:00 and disappears on Reset
- Sort controls reorder tasks and persist the new order
- Theme toggle applies class to `<html>` within 100 ms (verified via DevTools)
- Console shows zero errors across Chrome, Firefox, Edge, Safari
- Focus mode: Starting timer applies `data-focus="active"` to `<html>` and dashboard shifts to purple palette within 500 ms; stopping/resetting removes it and palette returns to active theme within 500 ms
- Theme toggle during focus mode: `data-theme` updates in localStorage but purple palette remains active; purple clears after Reset

### Performance Checks

- Measure Time to Interactive with DevTools on a cold load: must be ≤ 2 seconds
- Add 100 tasks and verify sort+render completes within 100 ms
