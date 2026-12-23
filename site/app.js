const THEME_KEY = "resume-theme";
const VISIT_SESSION_KEY = "resume-visit-counted";

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initial = saved || (prefersDark ? "dark" : "light");
  applyTheme(initial);

  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }
}

function initPrint() {
  const btn = document.getElementById("print-resume");
  if (btn) {
    btn.addEventListener("click", () => window.print());
  }
}

async function initVisitorCounter() {
  const el = document.getElementById("visitor-count");
  if (!el) return;

  try {
    const alreadyCounted = sessionStorage.getItem(VISIT_SESSION_KEY) === "1";
    const method = alreadyCounted ? "GET" : "POST";
    const res = await fetch("/api/visits", {
      method,
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    if (typeof data.count === "number") {
      el.textContent = data.count.toLocaleString();
      if (!alreadyCounted) {
        sessionStorage.setItem(VISIT_SESSION_KEY, "1");
      }
      return;
    }

    el.textContent = "—";
  } catch {
    el.textContent = "offline";
  }
}

initTheme();
initPrint();
initVisitorCounter();
