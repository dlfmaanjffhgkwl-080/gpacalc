(function () {
  "use strict";

  const STORAGE_KEY = "gpa-calc:v1";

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
    F: 0.0,
  };

  const LEVEL_BONUS = {
    regular: 0,
    honors: 0.5,
    ap: 1.0,
  };

  const LEVEL_LABEL = {
    regular: "Regular",
    honors: "Honors",
    ap: "AP/IB",
  };

  const DEMO_COURSES = [
    { name: "AP United States History", grade: "A", credits: 1, level: "ap" },
    { name: "Honors Pre-Calculus", grade: "A-", credits: 1, level: "honors" },
    { name: "English Literature", grade: "B+", credits: 1, level: "regular" },
    { name: "AP Biology", grade: "B", credits: 1, level: "ap" },
    { name: "Spanish III", grade: "A", credits: 1, level: "regular" },
    { name: "Physical Education", grade: "A+", credits: 0.5, level: "regular" },
  ];

  let courses = load();

  const form = document.getElementById("course-form");
  const nameEl = document.getElementById("course-name");
  const gradeEl = document.getElementById("course-grade");
  const creditsEl = document.getElementById("course-credits");
  const levelEl = document.getElementById("course-level");
  const tbody = document.getElementById("courses-body");
  const emptyEl = document.getElementById("courses-empty");
  const statUnweighted = document.getElementById("stat-unweighted");
  const statWeighted = document.getElementById("stat-weighted");
  const statCredits = document.getElementById("stat-credits");
  const statCourses = document.getElementById("stat-courses");
  const demoBtn = document.getElementById("load-demo");
  const clearBtn = document.getElementById("clear-all");

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidCourse);
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
    } catch {
      /* ignore */
    }
  }

  function isValidCourse(c) {
    return (
      c &&
      typeof c.name === "string" &&
      typeof c.grade === "string" &&
      GRADE_POINTS[c.grade] !== undefined &&
      typeof c.credits === "number" &&
      c.credits >= 0 &&
      typeof c.level === "string" &&
      LEVEL_BONUS[c.level] !== undefined
    );
  }

  function pointsFor(course) {
    const base = GRADE_POINTS[course.grade] ?? 0;
    const bonus = base === 0 ? 0 : LEVEL_BONUS[course.level] ?? 0;
    return { unweighted: base, weighted: base + bonus };
  }

  function totals() {
    let totalCredits = 0;
    let unweightedQuality = 0;
    let weightedQuality = 0;

    for (const c of courses) {
      const { unweighted, weighted } = pointsFor(c);
      totalCredits += c.credits;
      unweightedQuality += unweighted * c.credits;
      weightedQuality += weighted * c.credits;
    }

    return {
      totalCredits,
      unweightedGPA: totalCredits > 0 ? unweightedQuality / totalCredits : 0,
      weightedGPA: totalCredits > 0 ? weightedQuality / totalCredits : 0,
      count: courses.length,
    };
  }

  function render() {
    renderTable();
    renderResults();
  }

  function renderTable() {
    tbody.innerHTML = "";
    if (courses.length === 0) {
      emptyEl.style.display = "block";
      return;
    }
    emptyEl.style.display = "none";

    for (const c of courses) {
      const tr = document.createElement("tr");
      const pts = pointsFor(c);
      const weightedTotal = pts.weighted * c.credits;

      tr.appendChild(td("course-cell", "Course", makeCourseName(c.name)));
      tr.appendChild(td("", "Grade", makeGradePill(c.grade)));
      tr.appendChild(td("", "Credits", formatCredits(c.credits)));
      tr.appendChild(td("", "Level", makeLevelTag(c.level)));
      tr.appendChild(td("num", "Points", weightedTotal.toFixed(2)));

      const actionsTd = document.createElement("td");
      actionsTd.dataset.label = "";
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "icon-btn";
      removeBtn.setAttribute("aria-label", `Remove ${c.name || "course"}`);
      removeBtn.innerHTML =
        '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4l8 8M12 4l-8 8" stroke-linecap="round"/></svg>';
      removeBtn.addEventListener("click", () => removeCourse(c.id));
      actionsTd.appendChild(removeBtn);
      tr.appendChild(actionsTd);

      tbody.appendChild(tr);
    }
  }

  function td(className, label, content) {
    const cell = document.createElement("td");
    if (className) cell.className = className;
    if (label) cell.dataset.label = label;
    if (content instanceof Node) cell.appendChild(content);
    else cell.textContent = content;
    return cell;
  }

  function makeCourseName(name) {
    const span = document.createElement("span");
    span.className = "course-name";
    span.textContent = name || "Untitled course";
    return span;
  }

  function makeGradePill(grade) {
    const span = document.createElement("span");
    span.className = "grade-pill";
    span.dataset.grade = grade;
    span.textContent = grade.replace("-", "−");
    return span;
  }

  function makeLevelTag(level) {
    const span = document.createElement("span");
    span.className = `tag tag--${level}`;
    span.textContent = LEVEL_LABEL[level] || "Regular";
    return span;
  }

  function formatCredits(n) {
    return Number.isInteger(n) ? n.toFixed(1) : n.toString();
  }

  function renderResults() {
    const t = totals();
    statUnweighted.textContent = t.unweightedGPA.toFixed(2);
    statWeighted.textContent = t.weightedGPA.toFixed(2);
    statCredits.textContent = t.totalCredits.toFixed(1);
    statCourses.textContent = `${t.count} course${t.count === 1 ? "" : "s"}`;
  }

  function newId() {
    return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
  }

  function addCourse(payload) {
    courses.push({
      id: newId(),
      name: payload.name.trim(),
      grade: payload.grade,
      credits: payload.credits,
      level: payload.level,
    });
    save();
    render();
  }

  function removeCourse(id) {
    courses = courses.filter((c) => c.id !== id);
    save();
    render();
  }

  function clearAll() {
    if (courses.length === 0) return;
    if (!window.confirm("Remove all courses? This cannot be undone.")) return;
    courses = [];
    save();
    render();
  }

  function loadDemo() {
    if (courses.length > 0 && !window.confirm("Replace your current courses with demo data?")) {
      return;
    }
    courses = DEMO_COURSES.map((c) => ({ ...c, id: newId() }));
    save();
    render();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameEl.value.trim();
    const grade = gradeEl.value;
    const credits = parseFloat(creditsEl.value);
    const level = levelEl.value;

    if (!name) {
      nameEl.focus();
      return;
    }
    if (!Number.isFinite(credits) || credits < 0) {
      creditsEl.focus();
      return;
    }
    if (GRADE_POINTS[grade] === undefined) {
      gradeEl.focus();
      return;
    }
    if (LEVEL_BONUS[level] === undefined) {
      levelEl.focus();
      return;
    }

    addCourse({ name, grade, credits, level });
    nameEl.value = "";
    nameEl.focus();
  });

  demoBtn.addEventListener("click", loadDemo);
  clearBtn.addEventListener("click", clearAll);

  render();
})();
