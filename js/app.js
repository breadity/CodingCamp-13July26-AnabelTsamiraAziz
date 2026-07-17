// =============================================================================
// Section 1: Storage Layer
// Requirements: 7.1, 7.2, 7.3, 7.4
// =============================================================================

/**
 * storage — safe, centralised read/write access to localStorage.
 *
 * get(key, fallback)
 *   Reads the raw string stored under `key`, attempts JSON.parse, and returns
 *   the parsed value. Returns `fallback` if the key is missing (null/undefined),
 *   if the stored value cannot be parsed as valid JSON, or if any other error
 *   occurs. Never throws.
 *
 * set(key, value)
 *   Serialises `value` to a JSON string and writes it to localStorage under
 *   `key`. Fails silently (no exception propagated) if localStorage is
 *   unavailable or if JSON.stringify throws.
 */
const storage = {
  /**
   * @param {string} key
   * @param {*} fallback
   * @returns {*} parsed value, or fallback on any error / missing key
   */
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      // null  → key not present; undefined → shouldn't happen but guard anyway
      if (raw == null) {
        return fallback;
      }
      return JSON.parse(raw);
    } catch (_err) {
      return fallback;
    }
  },

  /**
   * @param {string} key
   * @param {*} value
   * @returns {void}
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Fail silently — localStorage may be unavailable (private browsing
      // quota exceeded, or security policy). The UI still reflects the
      // latest in-memory state; data simply won't persist this session.
    }
  },
};

// =============================================================================
// Section 2: Greeting Module
// Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7
// =============================================================================

/**
 * Returns a time-of-day greeting string for the given hour (0–23).
 * Falls back to "Hello!" if hour is NaN or otherwise not a valid integer
 * in [0, 23].
 *
 * Mapping:
 *   05–11  → "Good Morning!"
 *   12–17  → "Good Afternoon!"
 *   18–20  → "Good Evening!"
 *   21–23,
 *   00–04  → "Good Night!"
 *   NaN    → "Hello!"
 *
 * @param {number} hour
 * @returns {string}
 */
function getGreeting(hour) {
  if (typeof hour !== 'number' || isNaN(hour)) {
    return 'Hello!';
  }
  if (hour >= 5 && hour <= 11) {
    return 'Good Morning!';
  }
  if (hour >= 12 && hour <= 17) {
    return 'Good Afternoon!';
  }
  if (hour >= 18 && hour <= 20) {
    return 'Good Evening!';
  }
  if ((hour >= 21 && hour <= 23) || (hour >= 0 && hour <= 4)) {
    return 'Good Night!';
  }
  // Should not reach here for valid integer hours in [0,23], but guard anyway
  return 'Hello!';
}

/**
 * Returns the time portion of a Date as a zero-padded "HH:MM:SS" string.
 * Returns "--:--:--" if the date's getHours() returns NaN (e.g., Invalid Date).
 *
 * @param {Date} date
 * @returns {string}
 */
function formatTime(date) {
  const h = date.getHours();
  if (isNaN(h)) {
    return '--:--:--';
  }
  const m = date.getMinutes();
  const s = date.getSeconds();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * Returns the date portion of a Date as a locale-formatted long string,
 * e.g. "Wednesday, 16 July 2025".
 *
 * Uses the browser's locale (undefined) with options:
 *   weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
 *
 * @param {Date} date
 * @returns {string}
 */
function formatDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Creates a fresh Date, then updates the three Greeting Widget DOM elements:
 *   #clock        — HH:MM:SS or "--:--:--" on invalid date
 *   #date-display — locale long date string
 *   #greeting     — time-of-day greeting
 *
 * Called immediately on page load and then every 1000 ms via setInterval.
 *
 * @returns {void}
 */
function tickClock() {
  const now = new Date();
  const clockEl = document.getElementById('clock');
  const dateEl = document.getElementById('date-display');
  const greetingEl = document.getElementById('greeting');

  if (clockEl) clockEl.textContent = formatTime(now);
  if (dateEl) dateEl.textContent = formatDate(now);
  if (greetingEl) greetingEl.textContent = getGreeting(now.getHours());
}

// =============================================================================
// Section 3: Focus Timer Module
// Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 10.1, 10.2, 10.3, 10.4, 10.5
// =============================================================================

/**
 * timerState — in-memory state for the Focus Timer countdown.
 * Not persisted to localStorage; resets on every page load.
 *
 * @type {{ remainingSeconds: number, intervalId: number|null, isRunning: boolean }}
 */
const timerState = {
  remainingSeconds: 1500, // 25 minutes — overridden by setTimerDuration
  customDuration: 1500,   // the user-chosen duration; reset returns to this
  intervalId: null,
  isRunning: false,
};

/**
 * Converts a total number of seconds into a zero-padded "MM:SS" string.
 *
 * @param {number} seconds - Total seconds (0–1500)
 * @returns {string} e.g. "25:00", "04:09", "00:00"
 */
function formatTimerDisplay(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(m)}:${pad(s)}`;
}

/**
 * Starts the countdown timer.
 *
 * No-op if the timer is already running (`timerState.isRunning === true`)
 * or if there is no time left (`timerState.remainingSeconds === 0`).
 *
 * - Schedules `tickTimer` to fire every 1000 ms.
 * - Marks the timer as running.
 * - Disables the Start button.
 * - Enters focus mode (applies purple palette to `<html>`).
 *
 * @returns {void}
 */
function startTimer() {
  if (timerState.isRunning || timerState.remainingSeconds === 0) {
    return;
  }
  timerState.intervalId = setInterval(tickTimer, 1000);
  timerState.isRunning = true;
  const btnStart = document.getElementById('btn-start');
  if (btnStart) btnStart.disabled = true;
  const btnEditTimer = document.getElementById('btn-edit-timer');
  if (btnEditTimer) btnEditTimer.disabled = true;
  enterFocusMode();
}

/**
 * Pauses the countdown timer.
 *
 * - Clears the running interval.
 * - Marks the timer as not running.
 * - Re-enables the Start button so the user can resume.
 * - Exits focus mode (removes purple palette from `<html>`).
 *
 * @returns {void}
 */
function stopTimer() {
  clearInterval(timerState.intervalId);
  timerState.isRunning = false;
  const btnStart = document.getElementById('btn-start');
  if (btnStart) btnStart.disabled = false;
  const btnEditTimer = document.getElementById('btn-edit-timer');
  if (btnEditTimer) btnEditTimer.disabled = false;
  exitFocusMode();
}

/**
 * Resets the countdown timer back to 25:00 (1500 seconds).
 *
 * - Clears any running interval.
 * - Restores `remainingSeconds` to 1500 and marks the timer as not running.
 * - Updates `#timer-display` to show "25:00".
 * - Hides the completion message (`#timer-complete-msg`).
 * - Re-enables the Start button.
 * - Exits focus mode.
 *
 * @returns {void}
 */
function resetTimer() {
  clearInterval(timerState.intervalId);
  timerState.remainingSeconds = timerState.customDuration;
  timerState.isRunning = false;
  const timerDisplay = document.getElementById('timer-display');
  if (timerDisplay) timerDisplay.textContent = formatTimerDisplay(timerState.customDuration);
  const timerCompleteMsg = document.getElementById('timer-complete-msg');
  if (timerCompleteMsg) timerCompleteMsg.style.display = 'none';
  const btnStart = document.getElementById('btn-start');
  if (btnStart) btnStart.disabled = false;
  const btnEditTimer = document.getElementById('btn-edit-timer');
  if (btnEditTimer) btnEditTimer.disabled = false;
  exitFocusMode();
}

/**
 * Called on each interval tick (every 1000 ms while the timer is running).
 *
 * - Decrements `timerState.remainingSeconds` by 1.
 * - Updates `#timer-display` with the new formatted time.
 * - When `remainingSeconds` reaches 0:
 *     1. Calls `exitFocusMode()` first (palette reverts).
 *     2. Calls `stopTimer()` (clears interval, disables start button handled
 *        inside stopTimer — note: stopTimer also calls exitFocusMode again,
 *        which is safe and idempotent).
 *     3. Shows `#timer-complete-msg`.
 *
 * @returns {void}
 */
function tickTimer() {
  timerState.remainingSeconds -= 1;
  const timerDisplay = document.getElementById('timer-display');
  if (timerDisplay) {
    timerDisplay.textContent = formatTimerDisplay(timerState.remainingSeconds);
  }
  if (timerState.remainingSeconds === 0) {
    exitFocusMode();
    stopTimer();
    const timerCompleteMsg = document.getElementById('timer-complete-msg');
    if (timerCompleteMsg) timerCompleteMsg.style.display = '';
  }
}

/**
 * Enters focus mode by adding `data-focus="active"` to the `<html>` element.
 * CSS rules targeting `[data-focus="active"]` override the current theme and
 * apply the purple concentration palette.
 *
 * @returns {void}
 */
function enterFocusMode() {
  document.documentElement.setAttribute('data-focus', 'active');
}

/**
 * Exits focus mode by removing the `data-focus` attribute from `<html>`.
 * The active `data-theme` attribute then fully controls the displayed palette.
 *
 * @returns {void}
 */
function exitFocusMode() {
  document.documentElement.removeAttribute('data-focus');
}

// =============================================================================
// Timer Duration Editor
// Allows the user to customize the countdown duration freely.
// =============================================================================

/**
 * Opens the timer edit panel, pre-filling the current custom duration.
 * Disabled while the timer is running.
 */
function openTimerEdit() {
  if (timerState.isRunning) return;
  const panel = document.getElementById('timer-edit-panel');
  const minInput = document.getElementById('timer-edit-min');
  const secInput = document.getElementById('timer-edit-sec');
  const errorEl = document.getElementById('timer-edit-error');
  if (!panel) return;

  const totalSec = timerState.customDuration;
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (minInput) minInput.value = m;
  if (secInput) secInput.value = String(s).padStart(2, '0');
  if (errorEl) errorEl.textContent = '';

  panel.classList.add('visible');

  // Hide the main display and controls while editing (display:none = no ghost space)
  const display = document.getElementById('timer-display');
  const controls = document.getElementById('timer-controls');
  const completeMsg = document.getElementById('timer-complete-msg');
  if (display) display.style.display = 'none';
  if (controls) controls.style.display = 'none';
  if (completeMsg) completeMsg.style.display = 'none';

  if (minInput) minInput.focus();
}

/**
 * Validates and applies the new timer duration entered by the user.
 * Accepts 0–99 minutes and 0–59 seconds; total must be > 0.
 */
function applyTimerEdit() {
  const minInput = document.getElementById('timer-edit-min');
  const secInput = document.getElementById('timer-edit-sec');
  const errorEl = document.getElementById('timer-edit-error');

  const rawMin = parseInt(minInput ? minInput.value : '0', 10);
  const rawSec = parseInt(secInput ? secInput.value : '0', 10);

  // Validate
  if (isNaN(rawMin) || rawMin < 0 || rawMin > 99) {
    if (errorEl) errorEl.textContent = 'Minutes must be between 0 and 99.';
    return;
  }
  if (isNaN(rawSec) || rawSec < 0 || rawSec > 59) {
    if (errorEl) errorEl.textContent = 'Seconds must be between 0 and 59.';
    return;
  }
  const totalSeconds = rawMin * 60 + rawSec;
  if (totalSeconds === 0) {
    if (errorEl) errorEl.textContent = 'Duration must be greater than 0.';
    return;
  }

  // Apply
  timerState.customDuration = totalSeconds;
  timerState.remainingSeconds = totalSeconds;

  const timerDisplay = document.getElementById('timer-display');
  if (timerDisplay) timerDisplay.textContent = formatTimerDisplay(totalSeconds);

  closeTimerEdit();
}

/**
 * Closes the timer edit panel and restores the timer display.
 */
function closeTimerEdit() {
  const panel = document.getElementById('timer-edit-panel');
  if (panel) panel.classList.remove('visible');

  const display = document.getElementById('timer-display');
  const controls = document.getElementById('timer-controls');
  const completeMsg = document.getElementById('timer-complete-msg');
  if (display) display.style.display = '';
  if (controls) controls.style.display = '';
  if (completeMsg) completeMsg.style.display = '';
}

// =============================================================================
// Section 4: Task Module
// Requirements: 3.1 – 3.12, 4.1 – 4.6
// =============================================================================

/**
 * validateDescription(description)
 *
 * Pure function — no DOM or localStorage dependency.
 *
 * Returns { ok: false, error: "..." } when the description is:
 *   - empty or whitespace-only  (Requirement 3.3)
 *   - longer than 500 characters after trimming  (Requirement 3.12)
 *
 * Returns { ok: true } for all valid descriptions.
 *
 * @param {string} description
 * @returns {{ ok: boolean, error?: string }}
 */
function validateDescription(description) {
  if (typeof description !== 'string' || description.trim().length === 0) {
    return { ok: false, error: 'Task description cannot be empty.' };
  }
  if (description.trim().length > 500) {
    return { ok: false, error: 'Task description cannot exceed 500 characters.' };
  }
  return { ok: true };
}

/**
 * isDuplicate(description, tasks)
 *
 * Pure function — no DOM or localStorage dependency.
 *
 * Returns true if any *incomplete* task in `tasks` has a trimmed
 * description exactly equal to the trimmed input description.
 * Comparison is case-sensitive: "Buy milk" and "buy milk" are treated
 * as different tasks. Completed tasks are excluded from the check so
 * that a previously-completed task name can be re-used.
 *
 * Requirements: 3.2, 3.3, 3.12
 *
 * @param {string}   description - The candidate description to check.
 * @param {Array<{ description: string, completed: boolean }>} tasks
 * @returns {boolean}
 */
function isDuplicate(description, tasks) {
  const trimmed = description.trim();
  return tasks.some(
    (task) => !task.completed && task.description.trim() === trimmed
  );
}

// In-memory task state — loaded from localStorage on init
let tasks = [];

/**
 * loadTasks()
 *
 * Reads the persisted task array from localStorage into the in-memory `tasks`
 * array and returns it.
 *
 * Requirements: 3.11 (safe fallback on corrupt storage)
 *
 * @returns {Array<{id: string, description: string, completed: boolean, createdAt: number}>}
 */
function loadTasks() {
  tasks = storage.get('tasks', []);
  return tasks;
}

/**
 * saveTasks()
 *
 * Writes the current in-memory `tasks` array to localStorage.
 *
 * Requirements: 3.1 (persistence after add), 3.4–3.10
 *
 * @returns {void}
 */
function saveTasks() {
  storage.set('tasks', tasks);
}

// Drag-and-drop state for free task reordering
let dragSourceId = null;

/**
 * renderTasks()
 *
 * Clears the `#task-list` element and rebuilds it from the current in-memory
 * `tasks` array. Each task is rendered as an `<li>` containing:
 *   - A drag handle (⠿) for free reordering via HTML5 drag-and-drop
 *   - A toggle button (marks task complete/incomplete)
 *   - A `<span>` displaying the task description
 *   - An edit button
 *   - A delete button
 *   - An inline error `<span>` for edit-validation feedback
 *
 * Requirements: 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.1–4.6
 *
 * @returns {void}
 */
function renderTasks() {
  const list = document.getElementById('task-list');
  if (!list) return;

  list.innerHTML = '';

  tasks.forEach((task) => {
    // ── <li> ──────────────────────────────────────────────────────────────
    const li = document.createElement('li');
    li.setAttribute('data-task-id', task.id);
    li.setAttribute('draggable', 'true');
    if (task.completed) li.classList.add('completed');

    // ── Drag handle ───────────────────────────────────────────────────────
    const dragHandle = document.createElement('span');
    dragHandle.className = 'task-drag-handle';
    dragHandle.setAttribute('aria-hidden', 'true');
    dragHandle.textContent = '⠿';

    // ── Drag events (wired to the <li>, initiated via the handle) ─────────
    li.addEventListener('dragstart', (e) => {
      dragSourceId = task.id;
      li.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', task.id);
    });

    li.addEventListener('dragend', () => {
      li.classList.remove('dragging');
      list.querySelectorAll('li').forEach((el) => el.classList.remove('drag-over'));
      dragSourceId = null;
    });

    li.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragSourceId && dragSourceId !== task.id) {
        list.querySelectorAll('li').forEach((el) => el.classList.remove('drag-over'));
        li.classList.add('drag-over');
      }
    });

    li.addEventListener('dragleave', () => {
      li.classList.remove('drag-over');
    });

    li.addEventListener('drop', (e) => {
      e.preventDefault();
      li.classList.remove('drag-over');
      if (!dragSourceId || dragSourceId === task.id) return;

      const fromIndex = tasks.findIndex((t) => t.id === dragSourceId);
      const toIndex   = tasks.findIndex((t) => t.id === task.id);
      if (fromIndex === -1 || toIndex === -1) return;

      // Splice the dragged task into its new position
      const [moved] = tasks.splice(fromIndex, 1);
      tasks.splice(toIndex, 0, moved);

      saveTasks();
      renderTasks();
    });

    // ── Toggle button ─────────────────────────────────────────────────────
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'btn-toggle-task';
    toggleBtn.setAttribute('aria-label', task.completed ? 'Mark incomplete' : 'Mark complete');
    toggleBtn.textContent = task.completed ? '✓' : '○';
    toggleBtn.addEventListener('click', () => toggleTask(task.id));

    // ── Description span ──────────────────────────────────────────────────
    const descSpan = document.createElement('span');
    descSpan.className = 'task-description';
    descSpan.textContent = task.description;

    // ── Inline error span ─────────────────────────────────────────────────
    const inlineError = document.createElement('span');
    inlineError.className = 'task-inline-error';
    inlineError.setAttribute('role', 'alert');
    inlineError.textContent = '';

    // ── Edit button ───────────────────────────────────────────────────────
    const editBtn = document.createElement('button');
    editBtn.className = 'btn-edit-task';
    editBtn.setAttribute('aria-label', 'Edit task');
    editBtn.textContent = '✎';
    editBtn.addEventListener('click', () => {
      if (li.classList.contains('editing')) return;
      li.classList.add('editing');

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'task-edit-input';
      input.value = task.description;
      input.maxLength = 500;
      input.setAttribute('aria-label', 'Edit task description');
      li.replaceChild(input, descSpan);
      input.focus();
      input.select();

      const confirmEdit = () => {
        const newValue = input.value;
        const validation = validateDescription(newValue);
        if (!validation.ok) {
          inlineError.textContent = validation.error;
          input.focus();
          return;
        }
        inlineError.textContent = '';
        editTask(task.id, newValue);
      };

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') confirmEdit();
        if (e.key === 'Escape') {
          li.classList.remove('editing');
          li.replaceChild(descSpan, input);
          inlineError.textContent = '';
        }
      });

      input.addEventListener('blur', () => {
        if (li.classList.contains('editing')) confirmEdit();
      });
    });

    // ── Delete button ─────────────────────────────────────────────────────
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-delete-task';
    deleteBtn.setAttribute('aria-label', 'Delete task');
    deleteBtn.textContent = '✕';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    // ── Assemble <li>: handle first so it's leftmost ──────────────────────
    li.appendChild(dragHandle);
    li.appendChild(toggleBtn);
    li.appendChild(descSpan);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);
    li.appendChild(inlineError);

    list.appendChild(li);
  });
}

/**
 * sortTasks(mode)
 *
 * Sorts the in-memory `tasks` array in-place according to the specified mode,
 * persists the new order to localStorage, and re-renders the task list.
 *
 * Modes:
 *   'az'     — case-insensitive A→Z by description; ties resolved by ascending createdAt
 *   'za'     — case-insensitive Z→A by description; ties resolved by ascending createdAt
 *   'status' — incomplete tasks first, completed tasks last; within each group,
 *              ascending createdAt (preserves original creation order)
 *
 * No-op when `tasks` is empty (Requirement 4.5).
 *
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6
 *
 * @param {'az' | 'za' | 'status'} mode
 * @returns {void}
 */
function sortTasks(mode) {
  if (tasks.length === 0) return;

  if (mode === 'az') {
    tasks.sort((a, b) => {
      const aDesc = a.description.toLowerCase();
      const bDesc = b.description.toLowerCase();
      if (aDesc < bDesc) return -1;
      if (aDesc > bDesc) return 1;
      // Tie-break: earlier createdAt first (ascending)
      return a.createdAt - b.createdAt;
    });
  } else if (mode === 'za') {
    tasks.sort((a, b) => {
      const aDesc = a.description.toLowerCase();
      const bDesc = b.description.toLowerCase();
      if (aDesc > bDesc) return -1;
      if (aDesc < bDesc) return 1;
      // Tie-break: earlier createdAt first (ascending)
      return a.createdAt - b.createdAt;
    });
  } else if (mode === 'status') {
    tasks.sort((a, b) => {
      // incomplete (completed === false) before completed (completed === true)
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      // Within same group: ascending createdAt
      return a.createdAt - b.createdAt;
    });
  }

  saveTasks();
  renderTasks();
}

/**
 * addTask(description)
 *
 * Validates the description, checks for duplicates, pushes a new task object
 * into the in-memory array, persists, and re-renders.
 *
 * Requirements: 3.1, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9
 *
 * @param {string} description
 * @returns {void}
 */
function addTask(description) {
  const taskErrorEl = document.getElementById('task-error');

  // Validate description
  const validation = validateDescription(description);
  if (!validation.ok) {
    if (taskErrorEl) taskErrorEl.textContent = validation.error;
    return;
  }

  // Check for duplicate among incomplete tasks (case-sensitive exact match)
  if (isDuplicate(description, tasks)) {
    if (taskErrorEl) taskErrorEl.textContent = 'A task with this name already exists.';
    return;
  }

  // Generate a unique id
  const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : Date.now().toString() + Math.random().toString(36).slice(2);

  // Push new task
  tasks.push({
    id,
    description: description.trim(),
    completed: false,
    createdAt: Date.now(),
  });

  // Clear any previous error
  if (taskErrorEl) taskErrorEl.textContent = '';

  saveTasks();
  renderTasks();
}

/**
 * editTask(id, newDescription)
 *
 * Validates the new description, finds the task by id, updates its description,
 * persists, and re-renders.
 *
 * Requirements: 3.5, 3.6, 3.7, 3.10
 *
 * @param {string} id
 * @param {string} newDescription
 * @returns {void}
 */
function editTask(id, newDescription) {
  const validation = validateDescription(newDescription);
  if (!validation.ok) {
    // Show inline error near the matching task item if it exists in the DOM
    const taskItem = document.querySelector(`[data-task-id="${id}"]`);
    if (taskItem) {
      const inlineError = taskItem.querySelector('.task-inline-error');
      if (inlineError) inlineError.textContent = validation.error;
    }
    return;
  }

  const task = tasks.find((t) => t.id === id);
  if (task) {
    task.description = newDescription.trim();
    saveTasks();
    renderTasks();
  }
}

/**
 * toggleTask(id)
 *
 * Flips the `completed` boolean on the task with the given id, persists,
 * and re-renders.
 *
 * Requirements: 3.8, 3.9
 *
 * @param {string} id
 * @returns {void}
 */
function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    renderTasks();
  }
}

/**
 * deleteTask(id)
 *
 * Removes the task with the given id from the in-memory array, persists,
 * and re-renders.
 *
 * Requirements: 3.4, 3.10
 *
 * @param {string} id
 * @returns {void}
 */
function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  renderTasks();
}

// =============================================================================
// Section 5: Quick Links Module
// Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7
// =============================================================================

/**
 * isValidUrl(url)
 *
 * Pure function — no DOM or localStorage dependency.
 *
 * Returns true if and only if `url` starts with "http://" or "https://".
 * All other strings (empty string, relative paths, ftp://, data:, etc.)
 * return false.
 *
 * Requirements: 5.2
 *
 * @param {string} url
 * @returns {boolean}
 */
function isValidUrl(url) {
  return typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'));
}

// In-memory quick links state — loaded from localStorage on init
let quickLinks = [];

/**
 * loadQuickLinks()
 *
 * Reads the persisted quick links array from localStorage into the in-memory
 * `quickLinks` array and returns it.
 *
 * Requirements: 5.7 (safe fallback on corrupt storage)
 *
 * @returns {Array<{id: string, url: string, label: string}>}
 */
function loadQuickLinks() {
  quickLinks = storage.get('quickLinks', []);
  return quickLinks;
}

/**
 * saveQuickLinks()
 *
 * Writes the current in-memory `quickLinks` array to localStorage.
 *
 * Requirements: 5.5 (persistence)
 *
 * @returns {void}
 */
function saveQuickLinks() {
  storage.set('quickLinks', quickLinks);
}

/**
 * addQuickLink(url, label)
 *
 * Validates the URL, enforces label max 50 chars, falls back the label to
 * the url if empty/whitespace, generates an id, pushes the new link into the
 * in-memory array, persists, and re-renders.
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6
 *
 * @param {string} url
 * @param {string} label
 * @returns {void}
 */
function addQuickLink(url, label) {
  const linkErrorEl = document.getElementById('link-error');

  if (!isValidUrl(url)) {
    if (linkErrorEl) linkErrorEl.textContent = 'URL must start with http:// or https://';
    return;
  }

  // Trim label; fall back to url when empty/whitespace
  const trimmedLabel = (typeof label === 'string' ? label.trim() : '');
  const resolvedLabel = trimmedLabel.length > 0
    ? trimmedLabel.slice(0, 50)
    : url;

  // Generate a unique id
  const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : Date.now().toString() + Math.random().toString(36).slice(2);

  quickLinks.push({ id, url: url.trim(), label: resolvedLabel });

  if (linkErrorEl) linkErrorEl.textContent = '';

  saveQuickLinks();
  renderQuickLinks();
}

/**
 * deleteQuickLink(id)
 *
 * Removes the quick link with the given id from the in-memory array, persists,
 * and re-renders.
 *
 * Requirements: 5.3, 5.4
 *
 * @param {string} id
 * @returns {void}
 */
function deleteQuickLink(id) {
  quickLinks = quickLinks.filter((link) => link.id !== id);
  saveQuickLinks();
  renderQuickLinks();
}

/**
 * renderQuickLinks()
 *
 * Clears the `#quick-links-list` element and rebuilds it from the current
 * in-memory `quickLinks` array. Each link is rendered as an `<li>` containing:
 *   - An `<a>` element (opens in a new tab via `target="_blank"`)
 *   - A delete button
 *
 * Requirements: 5.5, 5.6
 *
 * @returns {void}
 */
function renderQuickLinks() {
  const list = document.getElementById('quick-links-list');
  if (!list) return;

  list.innerHTML = '';

  quickLinks.forEach((link) => {
    // Wrapper li — the grid cell
    const li = document.createElement('li');
    li.className = 'quick-link-item';
    li.setAttribute('data-link-id', link.id);

    // The link itself — a <button> that opens the URL
    const linkBtn = document.createElement('button');
    linkBtn.className = 'quick-link-btn';
    linkBtn.setAttribute('title', link.label);
    linkBtn.setAttribute('aria-label', `Open ${link.label}`);
    linkBtn.textContent = link.label;
    linkBtn.addEventListener('click', () => {
      window.open(link.url, '_blank', 'noopener,noreferrer');
    });

    // Delete (×) button — overlaid top-right, appears on hover
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-delete-link';
    deleteBtn.setAttribute('aria-label', `Delete link ${link.label}`);
    deleteBtn.textContent = '×';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteQuickLink(link.id);
    });

    li.appendChild(linkBtn);
    li.appendChild(deleteBtn);
    list.appendChild(li);
  });
}

// =============================================================================
// Section 6: Theme Module
// Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
// =============================================================================

/**
 * Reads the persisted theme from localStorage.
 * Returns 'dark' only when the stored value is exactly 'dark'.
 * Any other value (including missing key, null, corrupt data, or unknown
 * string) falls back to 'light'.
 *
 * @returns {'light' | 'dark'}
 */
function loadTheme() {
  const theme = storage.get('theme', 'light');
  return theme === 'dark' ? 'dark' : 'light';
}

/**
 * Persists the given theme string to localStorage.
 *
 * @param {'light' | 'dark'} theme
 * @returns {void}
 */
function saveTheme(theme) {
  storage.set('theme', theme);
}

/**
 * Applies the given theme to the document by setting the `data-theme`
 * attribute on the `<html>` root element. CSS rules keyed off
 * `[data-theme="dark"]` / `[data-theme="light"]` handle the actual
 * visual change. The attribute write is synchronous and completes well
 * within the 100 ms budget.
 *
 * @param {'light' | 'dark'} theme
 * @returns {void}
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
}

/**
 * Toggles the active theme between 'light' and 'dark'.
 *
 * Reads the current theme from the `data-theme` attribute on `<html>`
 * (falling back to 'light' if the attribute is absent), computes the
 * opposite value, applies it to the DOM, and persists it to localStorage.
 *
 * @returns {void}
 */
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  saveTheme(next);
}

// =============================================================================
// Section 7: Init — DOMContentLoaded bootstrapper
// (to be implemented in task 11.1)
// =============================================================================

/**
 * DOMContentLoaded bootstrapper
 *
 * Wires all modules together once the DOM is ready. Execution order:
 *
 *  1. Apply saved theme FIRST — before any paint — to prevent flash of
 *     unstyled content (FOUC). Requirements: 6.4, 6.5, 8.4
 *  2. Load and render tasks from localStorage. Requirements: 3.10, 3.11
 *  3. Load and render quick links from localStorage. Requirements: 5.6, 5.7
 *  4. Tick the clock immediately, then schedule it every 1 000 ms.
 *     Requirements: 1.1
 *  5. Initialise the timer display to "25:00". Requirements: 2.1
 *  6. Wire all button event listeners. Requirements: 3.10, 4.4, 5.6, 2.1
 *
 * @returns {void}
 */
document.addEventListener('DOMContentLoaded', function () {

  // ── 1. Theme — must be first to avoid FOUC ───────────────────────────────
  applyTheme(loadTheme());

  // ── 2. Tasks ─────────────────────────────────────────────────────────────
  loadTasks();
  renderTasks();

  // ── 3. Quick Links ────────────────────────────────────────────────────────
  loadQuickLinks();
  renderQuickLinks();

  // ── 4. Clock ──────────────────────────────────────────────────────────────
  tickClock();
  setInterval(tickClock, 1000);

  // ── 5. Timer display initialisation ──────────────────────────────────────
  const timerDisplay = document.getElementById('timer-display');
  if (timerDisplay) {
    timerDisplay.textContent = formatTimerDisplay(1500); // "25:00"
  }

  // ── 6. Event listeners ────────────────────────────────────────────────────

  // Add task
  const btnAddTask = document.getElementById('btn-add-task');
  if (btnAddTask) {
    btnAddTask.addEventListener('click', function () {
      const taskInput = document.getElementById('task-input');
      const taskErrorEl = document.getElementById('task-error');
      const value = taskInput ? taskInput.value : '';

      addTask(value);

      // Clear input only when there is no error displayed (error means addTask
      // rejected the input, so the user needs to see and correct it).
      if (taskErrorEl && taskErrorEl.textContent === '') {
        if (taskInput) taskInput.value = '';
      }
    });
  }

  // Sort buttons
  const btnSortAz = document.getElementById('btn-sort-az');
  if (btnSortAz) {
    btnSortAz.addEventListener('click', function () {
      sortTasks('az');
    });
  }

  const btnSortZa = document.getElementById('btn-sort-za');
  if (btnSortZa) {
    btnSortZa.addEventListener('click', function () {
      sortTasks('za');
    });
  }

  const btnSortStatus = document.getElementById('btn-sort-status');
  if (btnSortStatus) {
    btnSortStatus.addEventListener('click', function () {
      sortTasks('status');
    });
  }

  // Add quick link
  const btnAddLink = document.getElementById('btn-add-link');
  if (btnAddLink) {
    btnAddLink.addEventListener('click', function () {
      const urlInput = document.getElementById('link-url-input');
      const labelInput = document.getElementById('link-label-input');
      const linkErrorEl = document.getElementById('link-error');
      const url = urlInput ? urlInput.value : '';
      const label = labelInput ? labelInput.value : '';

      addQuickLink(url, label);

      // Clear inputs only when no error is showing (error means rejection)
      if (linkErrorEl && linkErrorEl.textContent === '') {
        if (urlInput) urlInput.value = '';
        if (labelInput) labelInput.value = '';
      }
    });
  }

  // Timer edit button
  const btnEditTimer = document.getElementById('btn-edit-timer');
  if (btnEditTimer) {
    btnEditTimer.addEventListener('click', function () {
      openTimerEdit();
    });
  }

  const btnTimerSet = document.getElementById('btn-timer-set');
  if (btnTimerSet) {
    btnTimerSet.addEventListener('click', function () {
      applyTimerEdit();
    });
  }

  const btnTimerCancel = document.getElementById('btn-timer-cancel');
  if (btnTimerCancel) {
    btnTimerCancel.addEventListener('click', function () {
      closeTimerEdit();
    });
  }

  // Also allow Enter key in either input to confirm
  ['timer-edit-min', 'timer-edit-sec'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') applyTimerEdit();
        if (e.key === 'Escape') closeTimerEdit();
      });
    }
  });

  // Timer buttons
  const btnStart = document.getElementById('btn-start');
  if (btnStart) {
    btnStart.addEventListener('click', function () {
      startTimer();
    });
  }

  const btnStop = document.getElementById('btn-stop');
  if (btnStop) {
    btnStop.addEventListener('click', function () {
      stopTimer();
    });
  }

  const btnReset = document.getElementById('btn-reset');
  if (btnReset) {
    btnReset.addEventListener('click', function () {
      resetTimer();
    });
  }

  // Theme toggle
  const btnThemeToggle = document.getElementById('btn-theme-toggle');
  if (btnThemeToggle) {
    btnThemeToggle.addEventListener('click', function () {
      toggleTheme();
    });
  }
});
