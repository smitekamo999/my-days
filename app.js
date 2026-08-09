/**
 * app.js
 * -----------------------------------------------------------------
 * My Days — one feature, done properly: add a day, watch it count
 * down, saved locally. Everything the app needs lives in this one
 * file on purpose, since there's only one feature to support.
 * -----------------------------------------------------------------
 */

(() => {
  "use strict";

  const STORAGE_KEY = "mydays:countdowns";

  // Old keys from a previous, larger version of this app (settings,
  // money, savings goals) — no longer used. Clearing them out keeps
  // this user's browser storage tidy.
  ["mydays:settings", "mydays:money", "mydays:savingsGoals"].forEach((key) => {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  });

  // ===================================================================
  // STORAGE
  // -----------------------------------------------------------------
  // localStorage is scoped per browser, per device, per site origin —
  // there is no server and no shared database, so one person's saved
  // days can never appear for anyone else.
  // ===================================================================
  const Storage = {
    getAll() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (err) {
        console.warn("My Days: couldn't read saved days, starting fresh.", err);
        return [];
      }
    },
    saveAll(list) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        return true;
      } catch (err) {
        console.warn("My Days: couldn't save — your browser storage may be full or disabled.", err);
        return false;
      }
    },
  };

  // ===================================================================
  // DATE MATH
  // ===================================================================
  const DateUtils = {
    startOfDay(d) {
      const copy = new Date(d);
      copy.setHours(0, 0, 0, 0);
      return copy;
    },
    daysBetween(a, b) {
      const MS_PER_DAY = 24 * 60 * 60 * 1000;
      const start = this.startOfDay(a).getTime();
      const end = this.startOfDay(b).getTime();
      return Math.round((end - start) / MS_PER_DAY);
    },
    parseISODate(str) {
      const [y, m, d] = str.split("-").map(Number);
      return new Date(y, m - 1, d);
    },
    isValidDate(d) {
      return d instanceof Date && !isNaN(d.getTime());
    },
    formatMedium(date) {
      return date.toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
    },
    msUntilNextMidnight() {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
      return next.getTime() - now.getTime();
    },
  };

  /** Given a stored day { date: "YYYY-MM-DD" }, returns days remaining + state. */
  function calculateCountdown(item, today = new Date()) {
    const target = DateUtils.parseISODate(item.date);
    const days = DateUtils.daysBetween(today, target);
    return {
      days,
      isToday: days === 0,
      isPast: days < 0,
      date: target,
    };
  }

  // ===================================================================
  // RENDERING
  // ===================================================================
  const appEl = document.getElementById("app");
  const fabEl = document.getElementById("fab-add");

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function captionFor(calc) {
    if (calc.isToday) return "It's today";
    if (calc.isPast) {
      const n = Math.abs(calc.days);
      return n === 1 ? "1 day ago" : `${n} days ago`;
    }
    return calc.days === 1 ? "day to go" : "days to go";
  }

  function bigNumberFor(calc) {
    if (calc.isToday) return "Today";
    return String(Math.abs(calc.days));
  }

  function render() {
    const today = new Date();
    const list = Storage.getAll();

    if (list.length === 0) {
      fabEl.hidden = true;
      appEl.innerHTML = `
        <div class="empty">
          <div class="empty-orb" aria-hidden="true"></div>
          <h1 class="empty-title">What are you<br />counting down to?</h1>
          <p class="empty-body">Add a birthday, a trip, a big day — anything. My Days keeps a beautiful, live countdown, saved right here on your device.</p>
          <button class="btn-empty-cta" type="button" data-action="open-add">+ Add Your Day</button>
        </div>`;
      return;
    }

    fabEl.hidden = false;

    // Sort: soonest upcoming first; if everything is in the past,
    // the most recently passed day leads instead.
    const withCalc = list.map((item) => ({ item, calc: calculateCountdown(item, today) }));
    withCalc.sort((a, b) => {
      const aRank = a.calc.isPast ? 1 : 0;
      const bRank = b.calc.isPast ? 1 : 0;
      if (aRank !== bRank) return aRank - bRank;
      return aRank === 0 ? a.calc.days - b.calc.days : b.calc.days - a.calc.days;
    });

    const [hero, ...rest] = withCalc;

    const heroHtml = `
      <section class="hero">
        <button class="hero-remove" type="button" data-action="delete" data-id="${hero.item.id}" aria-label="Remove ${escapeHtml(hero.item.name)}">✕</button>
        <p class="hero-eyebrow">${hero.calc.isPast ? "Looking back" : "Next up"}</p>
        <h1 class="hero-name">${escapeHtml(hero.item.name)}</h1>
        <div class="hero-number ${hero.calc.isToday ? "is-today" : ""}">${bigNumberFor(hero.calc)}</div>
        <p class="hero-caption">${captionFor(hero.calc)}</p>
        <p class="hero-date">${DateUtils.formatMedium(hero.calc.date)}</p>
      </section>`;

    const restHtml = rest.length
      ? `
      <section class="other-days">
        <h2 class="section-label">Also counting down</h2>
        <div class="days-grid">
          ${rest.map(({ item, calc }, i) => dayCard(item, calc, i)).join("")}
        </div>
      </section>`
      : "";

    appEl.innerHTML = heroHtml + restHtml;
  }

  function dayCard(item, calc, index) {
    const numberClass = calc.isToday ? "is-today" : calc.isPast ? "is-past" : "";
    const delay = Math.min(index * 0.04, 0.3);
    return `
      <div class="day-card" style="animation-delay:${delay}s" data-id="${item.id}">
        <button class="day-card__delete" type="button" data-action="delete" data-id="${item.id}" aria-label="Remove ${escapeHtml(item.name)}">✕</button>
        <p class="day-card__name">${escapeHtml(item.name)}</p>
        <p class="day-card__number ${numberClass}">${bigNumberFor(calc)}</p>
        <p class="day-card__caption">${captionFor(calc)}</p>
      </div>`;
  }

  // ===================================================================
  // TOAST
  // ===================================================================
  function toast(message) {
    const root = document.getElementById("toast-root");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add("is-visible"));
    setTimeout(() => {
      el.classList.remove("is-visible");
      setTimeout(() => el.remove(), 300);
    }, 2200);
  }

  // ===================================================================
  // ADD-A-DAY MODAL
  // ===================================================================
  function openAddModal() {
    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="modal-overlay" data-action="close-modal">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onclick="event.stopPropagation()">
          <h2 id="modal-title">Add your day</h2>
          <form id="day-form">
            <div class="field">
              <label for="day-name">What is it?</label>
              <input type="text" id="day-name" required maxlength="40" placeholder="e.g. Thabo's birthday" autocomplete="off" />
            </div>
            <div class="field">
              <label for="day-date">When?</label>
              <input type="date" id="day-date" required />
            </div>
            <p class="form-error" id="day-error" hidden></p>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Add</button>
            </div>
          </form>
        </div>
      </div>`;

    document.getElementById("day-form").addEventListener("submit", (e) => {
      e.preventDefault();
      submitNewDay();
    });

    // Focus the first field, but avoid mobile Safari auto-zoom/jank
    // by waiting for the slide-up animation to finish.
    setTimeout(() => document.getElementById("day-name").focus(), 220);
  }

  function submitNewDay() {
    const name = document.getElementById("day-name").value.trim();
    const dateStr = document.getElementById("day-date").value;
    const errorEl = document.getElementById("day-error");

    if (!name) {
      showError(errorEl, "Give it a name first.");
      return;
    }
    const parsed = dateStr ? DateUtils.parseISODate(dateStr) : null;
    if (!parsed || !DateUtils.isValidDate(parsed)) {
      showError(errorEl, "Pick a valid date.");
      return;
    }

    const list = Storage.getAll();
    list.push({
      id: newId(),
      name,
      date: dateStr,
      createdAt: Date.now(),
    });
    Storage.saveAll(list);

    closeModal();
    render();
    toast("Added ✨");
  }

  function showError(el, msg) {
    el.textContent = msg;
    el.hidden = false;
  }

  function closeModal() {
    document.getElementById("modal-root").innerHTML = "";
  }

  function deleteDay(id) {
    const list = Storage.getAll().filter((d) => d.id !== id);
    Storage.saveAll(list);
    render();
    toast("Removed");
  }

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  // ===================================================================
  // EVENTS
  // ===================================================================
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id;

    switch (action) {
      case "open-add":
        openAddModal();
        break;
      case "close-modal":
        closeModal();
        break;
      case "delete":
        deleteDay(id);
        break;
    }
  });

  fabEl.addEventListener("click", () => openAddModal());

  // ===================================================================
  // KEEP THE COUNTDOWN ACCURATE OVER TIME
  // -----------------------------------------------------------------
  // A day-granularity countdown only needs to change once every 24
  // hours, but we also re-check whenever the tab regains focus (in
  // case the device was asleep or the tab was backgrounded, which can
  // pause timers), plus a light interval as a safety net.
  // ===================================================================
  function scheduleMidnightRefresh() {
    setTimeout(() => {
      render();
      scheduleMidnightRefresh();
    }, DateUtils.msUntilNextMidnight());
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") render();
  });

  window.addEventListener("focus", render);

  // ===================================================================
  // SERVICE WORKER
  // ===================================================================
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch((err) => {
        console.warn("Service worker registration failed:", err);
      });
    });
  }

  // ===================================================================
  // INIT
  // ===================================================================
  render();
  scheduleMidnightRefresh();
  setInterval(render, 30 * 60 * 1000); // safety net every 30 min
})();
