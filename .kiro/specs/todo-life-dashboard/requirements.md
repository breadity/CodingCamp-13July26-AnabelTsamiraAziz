# Requirements Document

## Introduction

The To-Do List Life Dashboard is a client-side web application built with HTML, CSS, and vanilla JavaScript. It serves as a personal productivity hub combining a live clock/greeting, a Pomodoro-style focus timer, a persistent task manager, and a quick-access link launcher — all stored locally in the browser via the Local Storage API. The app requires no backend, no framework, and no complex setup.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **User**: The person using the Dashboard in a browser.
- **Task**: A to-do item composed of a text description and a completion state.
- **Task_List**: The ordered collection of Tasks managed by the Dashboard.
- **Focus_Timer**: The 25-minute countdown timer component.
- **Quick_Link**: A named URL entry saved by the User for fast access.
- **Quick_Link_Library**: The collection of Quick_Links managed by the Dashboard.
- **Local_Storage**: The browser's `localStorage` API used for all persistence.
- **Theme**: The visual color scheme of the Dashboard, either light or dark.
- **Greeting_Widget**: The component that displays the current time, date, and a contextual greeting message.

---

## Requirements

### Requirement 1: Greeting Widget

**User Story:** As a User, I want to see the current time, date, and a greeting appropriate to the time of day, so that I feel oriented and welcomed when I open the Dashboard.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM:SS 24-hour format, updated every second using a recurring 1000 ms interval.
2. THE Greeting_Widget SHALL display the current date using the locale-based long weekday format (e.g., "Wednesday, 16 July, 2025").
3. WHEN the local hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the message "Good Morning".
4. WHEN the local hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the message "Good Afternoon".
5. WHEN the local hour is between 18:00 and 20:59, THE Greeting_Widget SHALL display the message "Good Evening".
6. WHEN the local hour is between 21:00 (same calendar day) and 04:59 (next calendar day), THE Greeting_Widget SHALL display the message "Good Night".
7. IF the local time cannot be determined (e.g., Date object returns NaN), THEN THE Greeting_Widget SHALL display a static fallback string "Hello!" in place of the time-based greeting, and display "--:--:--" in place of the clock.

---

### Requirement 2: Focus Timer

**User Story:** As a User, I want a 25-minute countdown timer with Start, Stop, and Reset controls, so that I can apply the Pomodoro technique to maintain focus during work sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise to a countdown of 25 minutes and display the time in MM:SS format (e.g., "25:00") on page load.
2. WHEN the User activates the Start control, THE Focus_Timer SHALL begin counting down one second per second from the current displayed time.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed MM:SS value every second.
4. WHEN the User activates the Stop control, THE Focus_Timer SHALL pause the countdown and retain the current remaining time so that a subsequent Start resumes from that value.
5. WHEN the User activates the Reset control, THE Focus_Timer SHALL stop any active countdown, reset the displayed time to "25:00", and re-enable the Start control.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display a visible on-page completion message that persists until the User activates the Reset control.
7. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the Start control to prevent duplicate intervals.
8. IF the User activates the Start control while the displayed time is already 00:00, THEN THE Focus_Timer SHALL take no action and keep the Start control disabled until Reset is activated.

---

### Requirement 3: Task Management

**User Story:** As a User, I want to add, edit, complete, and delete tasks in a persistent list, so that I can track my work items across browser sessions.

#### Acceptance Criteria

1. WHEN the User submits a non-empty task description (after whitespace trimming), THE Task_List SHALL add a new Task with a unique identifier, the trimmed description, and a default completion state of incomplete, and immediately persist the updated Task_List to Local_Storage.
2. IF the User submits a task description that is identical (case-insensitive, after whitespace trimming) to an existing incomplete Task, THEN THE Task_List SHALL reject the submission and display an inline error message indicating the duplicate.
3. IF the User submits an empty or whitespace-only task description, THEN THE Task_List SHALL reject the submission and display an inline error message.
4. WHEN the User activates the edit control for a Task, THE Task_List SHALL allow the User to modify the Task description inline.
5. WHEN the User confirms an edited Task description that is non-empty and non-whitespace-only (after trimming), THE Task_List SHALL update the Task with the trimmed description and persist the change to Local_Storage.
6. IF the User confirms an edited Task description that is empty or whitespace-only, THEN THE Task_List SHALL reject the update and display an inline error message without altering the existing description.
7. WHEN the User activates the complete control for a Task, THE Task_List SHALL toggle the Task's completion state and apply a strikethrough visual style to the Task description text when the Task is in the completed state.
8. WHEN the User activates the delete control for a Task, THE Task_List SHALL remove the Task permanently from the Task_List and immediately persist the updated Task_List to Local_Storage.
9. THE Task_List SHALL persist all Tasks to Local_Storage after every add, edit-confirm, complete-toggle, or delete operation.
10. WHEN the Dashboard loads, THE Task_List SHALL restore all previously saved Tasks from Local_Storage and render them within 2 seconds.
11. IF Local_Storage is unavailable or the stored tasks value is not valid JSON on load, THEN THE Task_List SHALL initialise with an empty list without throwing an unhandled exception.
12. THE Task_List SHALL enforce a maximum description length of 500 characters per Task; any input exceeding this limit SHALL be truncated or rejected with an inline error message.

---

### Requirement 4: Task Sorting

**User Story:** As a User, I want to sort my task list, so that I can prioritise and review tasks in a meaningful order.

#### Acceptance Criteria

1. WHEN the User activates the sort-ascending control, THE Task_List SHALL reorder Tasks case-insensitively alphabetically by description from A to Z.
2. WHEN the User activates the sort-descending control, THE Task_List SHALL reorder Tasks case-insensitively alphabetically by description from Z to A.
3. WHEN the User activates the sort-by-status control, THE Task_List SHALL reorder Tasks so that incomplete Tasks appear before completed Tasks, with ties within each group resolved by original creation order (ascending).
4. WHEN a sort operation is applied, THE Task_List SHALL persist the new order to Local_Storage so that the sorted order is restored on the next page load.
5. WHEN a sort operation is applied to a Task_List containing zero Tasks, THE Task_List SHALL perform no reordering and display no error.
6. WHEN the sort-ascending or sort-descending control is applied and two Tasks have identical descriptions (case-insensitive), THE Task_List SHALL resolve the tie by placing the Task with the earlier creation order first.

---

### Requirement 5: Quick Links

**User Story:** As a User, I want to save and launch favourite website links from the Dashboard, so that I can navigate to frequently used URLs without leaving the app.

#### Acceptance Criteria

1. WHEN the User submits a valid URL with an optional display label, THE Quick_Link_Library SHALL add a new Quick_Link using the provided label (or the URL string itself if no label is provided) and immediately persist the updated Quick_Link_Library to Local_Storage.
2. IF the User submits a URL that is not a valid absolute URL (i.e., does not begin with `http://` or `https://`), THEN THE Quick_Link_Library SHALL reject the submission, display an inline validation error, and retain the entered value in the input field.
3. THE Quick_Link_Library SHALL enforce a maximum display label length of 50 characters; any label exceeding this limit SHALL be rejected with an inline error message.
4. WHEN the User activates a Quick_Link button, THE Dashboard SHALL open the associated URL in a new browser tab without navigating away from the current tab.
5. WHEN the User activates the delete control for a Quick_Link, THE Quick_Link_Library SHALL remove the Quick_Link and persist the updated collection to Local_Storage within 500 ms.
6. WHEN the Dashboard loads, THE Quick_Link_Library SHALL restore all previously saved Quick_Links from Local_Storage in the order they were saved.
7. IF Local_Storage is unavailable or the stored quickLinks value is not valid JSON on load, THEN THE Quick_Link_Library SHALL initialise with an empty list without throwing an unhandled exception.

---

### Requirement 6: Light/Dark Mode

**User Story:** As a User, I want to toggle between light and dark visual themes, so that I can choose the appearance that is comfortable for my environment.

#### Acceptance Criteria

1. WHEN the User activates the theme-toggle control, THE Dashboard SHALL switch the active Theme from light to dark, or from dark to light.
2. WHEN the Theme changes, THE Dashboard SHALL apply the corresponding CSS class or attribute to the root element within 100 milliseconds so that all components update their colours simultaneously.
3. WHEN the User activates the theme-toggle control, THE Dashboard SHALL persist the newly selected Theme value to Local_Storage within 500 ms.
4. WHEN the Dashboard loads, THE Dashboard SHALL restore the previously saved Theme from Local_Storage before rendering any visible content.
5. IF no previously saved Theme exists in Local_Storage, THEN THE Dashboard SHALL apply the light Theme as the default.

---

### Requirement 7: Data Persistence Layer

**User Story:** As a User, I want all my data to survive page refreshes and browser restarts, so that I never lose my tasks, links, or preferences.

#### Acceptance Criteria

1. THE Dashboard SHALL store Task_List data under the fixed Local_Storage key `"tasks"`.
2. THE Dashboard SHALL store Quick_Link_Library data under the fixed Local_Storage key `"quickLinks"`.
3. THE Dashboard SHALL store Theme preference under the fixed Local_Storage key `"theme"`.
4. IF Local_Storage is unavailable or a read operation returns a value that is null, undefined, or not parseable as valid JSON, THEN THE Dashboard SHALL fall back to the following defaults for the affected data set without throwing an unhandled exception: an empty array for `"tasks"`, an empty array for `"quickLinks"`, and the light Theme for `"theme"`.

---

### Requirement 8: File Structure and Code Organisation

**User Story:** As a developer, I want the project organised into exactly one CSS file and one JavaScript file, so that the codebase remains clean, readable, and easy to maintain.

#### Acceptance Criteria

1. THE Dashboard SHALL be structured with exactly one HTML entry-point file at the project root.
2. THE Dashboard SHALL include exactly one CSS file located in the `css/` directory.
3. THE Dashboard SHALL include exactly one JavaScript file located in the `js/` directory.
4. WHEN the HTML entry-point file is opened via the `file://` protocol in a supported browser, THE Dashboard SHALL render all UI components and complete all Local_Storage read/write operations without any console errors.

---

### Requirement 9: Browser Compatibility and Performance

**User Story:** As a User, I want the Dashboard to load quickly and respond without lag across modern browsers, so that the experience feels smooth regardless of which browser I use.

#### Acceptance Criteria

1. THE Dashboard SHALL render and function correctly in the latest stable versions of Chrome, Firefox, Edge, and Safari at the time of project submission.
2. WHEN the Dashboard is loaded on a machine with at minimum a quad-core 2 GHz processor and 8 GB RAM with no network dependency, THE Dashboard SHALL complete initial render within 2 seconds.
3. WHEN the User interacts with any control (add task, toggle theme, start timer, etc.), THE Dashboard SHALL reflect the change in the UI within 100 milliseconds.

---

### Requirement 10: Focus Mode Visual Indicator

**User Story:** As a User, I want the Dashboard's color scheme to shift to a focused purple palette when the timer is running, so that I get a clear visual cue that a focus session is active.

#### Acceptance Criteria

1. WHEN the User activates the Start control and the Focus_Timer begins counting down, THE Dashboard SHALL transition the active color scheme to a "focus mode" purple palette within 500 milliseconds using a CSS transition.
2. WHEN the User activates the Stop control and the Focus_Timer is paused, THE Dashboard SHALL transition the color scheme back to the previously active Theme (light or dark) within 500 milliseconds using a CSS transition.
3. WHEN the User activates the Reset control, THE Dashboard SHALL transition the color scheme back to the previously active Theme (light or dark) within 500 milliseconds using a CSS transition.
4. WHEN the countdown reaches 00:00 and the Focus_Timer stops automatically, THE Dashboard SHALL transition the color scheme back to the previously active Theme (light or dark) within 500 milliseconds using a CSS transition.
5. THE focus mode purple palette SHALL be applied by adding a `data-focus="active"` attribute to the `<html>` root element when the timer is running, and removing it when the timer is stopped, paused, or reset.
6. THE focus mode purple palette SHALL define distinct color tokens for backgrounds, text, and interactive elements using purple hues (e.g., deep purple backgrounds, light lavender text) so that the entire Dashboard visually reflects the focused state.
7. THE focus mode color transition SHALL be implemented using CSS `transition` on custom property consumers or direct property transitions — no JavaScript animation loops.
8. WHEN the Focus_Timer is in focus mode AND the User activates the theme-toggle control, THE Dashboard SHALL toggle between the light and dark themes for persistent preference storage, but the purple focus palette SHALL remain active until the timer stops or is reset.
