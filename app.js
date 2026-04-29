const GRADE_POINTS = {
  "A+": 4.0,
  A: 4.0,
  "A-": 3.7,
  "B+": 3.3,
  B: 3.0,
  "B-": 2.7,
  "C+": 2.3,
  C: 2.0,
  "C-": 1.7,
  "D+": 1.3,
  D: 1.0,
  "D-": 0.7,
  F: 0
};

const LEVEL_BONUS = {
  regular: 0,
  honors: 0.5,
  ap: 1.0
};

const STORAGE_KEY = "hs-gpa-courses-v1";

const form = document.getElementById("course-form");
const tableBody = document.getElementById("course-table-body");
const resetBtn = document.getElementById("reset-btn");
const demoBtn = document.getElementById("demo-btn");
const appStatusEl = document.getElementById("app-status");
const unweightedGpaEl = document.getElementById("unweighted-gpa");
const weightedGpaEl = document.getElementById("weighted-gpa");
const totalCreditsEl = document.getElementById("total-credits");

let courses = loadCourses();
render();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);

  const course = {
    id: createCourseId(),
    name: String(formData.get("courseName")).trim(),
    grade: String(formData.get("grade")),
    credits: Number(formData.get("credits")),
    level: String(formData.get("level"))
  };

  if (
    !course.name ||
    GRADE_POINTS[course.grade] === undefined ||
    LEVEL_BONUS[course.level] === undefined ||
    !Number.isFinite(course.credits) ||
    course.credits <= 0
  ) {
    alert("Please enter valid course details.");
    return;
  }

  courses.push(course);
  persistAndRender();
  setStatus(`Added ${course.name}. ${courses.length} course(s) in your list.`);
  form.reset();
  document.getElementById("credits").value = "1";
});

demoBtn.addEventListener("click", () => {
  courses = [
    { id: createCourseId(), name: "English 11", grade: "A-", credits: 1, level: "regular" },
    { id: createCourseId(), name: "AP Biology", grade: "B+", credits: 1, level: "ap" },
    { id: createCourseId(), name: "Honors Algebra II", grade: "A", credits: 1, level: "honors" },
    { id: createCourseId(), name: "US History", grade: "B", credits: 1, level: "regular" }
  ];
  persistAndRender();
  setStatus("Demo semester loaded. You can edit by deleting and adding your own classes.");
});

resetBtn.addEventListener("click", () => {
  if (!courses.length) {
    setStatus("Nothing to clear yet.");
    return;
  }

  const confirmReset = window.confirm("Clear all courses?");
  if (!confirmReset) {
    return;
  }

  courses = [];
  persistAndRender();
  setStatus("All courses cleared.");
});

tableBody.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement) || !target.dataset.removeId) {
    return;
  }

  courses = courses.filter((course) => course.id !== target.dataset.removeId);
  persistAndRender();
  setStatus(`Course removed. ${courses.length} remaining.`);
});

function persistAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
  render();
}

function render() {
  renderTable();
  renderStats();
  if (!courses.length) {
    setStatus("Ready. Add a course to begin.");
  }
}

function renderTable() {
  if (!courses.length) {
    tableBody.innerHTML = `
      <tr class="placeholder">
        <td colspan="6">No courses yet. Add your first class above.</td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = courses.map((course) => {
    const unweightedPoints = GRADE_POINTS[course.grade];
    const weightedPoints = (unweightedPoints + LEVEL_BONUS[course.level]).toFixed(2);
    const levelLabel = levelToLabel(course.level);

    return `
      <tr>
        <td>${escapeHtml(course.name)}</td>
        <td>${course.grade}</td>
        <td>${course.credits.toFixed(1)}</td>
        <td>${levelLabel}</td>
        <td>${weightedPoints}</td>
        <td>
          <button class="row-delete" data-remove-id="${course.id}" aria-label="Delete ${escapeHtml(course.name)}">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

function renderStats() {
  let totalCredits = 0;
  let unweightedTotalPoints = 0;
  let weightedTotalPoints = 0;

  for (const course of courses) {
    const credits = course.credits;
    const basePoints = GRADE_POINTS[course.grade];
    const weightedPoints = basePoints + LEVEL_BONUS[course.level];

    totalCredits += credits;
    unweightedTotalPoints += basePoints * credits;
    weightedTotalPoints += weightedPoints * credits;
  }

  const unweightedGpa = totalCredits ? unweightedTotalPoints / totalCredits : 0;
  const weightedGpa = totalCredits ? weightedTotalPoints / totalCredits : 0;

  unweightedGpaEl.textContent = unweightedGpa.toFixed(2);
  weightedGpaEl.textContent = weightedGpa.toFixed(2);
  totalCreditsEl.textContent = totalCredits.toFixed(1);
}

function loadCourses() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item) => (
      item &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      GRADE_POINTS[item.grade] !== undefined &&
      typeof item.credits === "number" &&
      item.credits > 0 &&
      LEVEL_BONUS[item.level] !== undefined
    ));
  } catch (error) {
    return [];
  }
}

function levelToLabel(level) {
  if (level === "honors") {
    return "Honors";
  }
  if (level === "ap") {
    return "AP / IB";
  }
  return "Regular";
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createCourseId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `course-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function setStatus(message) {
  appStatusEl.textContent = message;
}
