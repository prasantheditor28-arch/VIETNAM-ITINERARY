// 1. Sticky WhatsApp CTA visibility (only when Hero, Enquire, and Footer are out of view)
const stickyCta = document.querySelector("[data-sticky-cta]");
const watchedSections = document.querySelectorAll("[data-hero], [data-enquire], [data-footer]");

if (stickyCta && watchedSections.length) {
  const visibleMap = new Map();

  const updateSticky = () => {
    const anyVisible = Array.from(visibleMap.values()).some(Boolean);
    stickyCta.classList.toggle("is-visible", !anyVisible);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        visibleMap.set(entry.target, entry.isIntersecting);
      });
      updateSticky();
    },
    { threshold: 0.05 }
  );

  watchedSections.forEach((el) => {
    visibleMap.set(el, true);
    observer.observe(el);
  });
}

// 2. Smooth Multi-Leg Animated Vietnam Route Map (Van -> Flight -> Flight -> Van/Cruise)
(function initVietnamRouteMap() {
  const routeMap = document.querySelector("[data-route-map]");
  if (!routeMap) return;

  const legRoadSouth = document.getElementById("legRoadSouth");
  const legFlightPqc = document.getElementById("legFlightPqc");
  const legFlightHan = document.getElementById("legFlightHan");
  const legCoastHalong = document.getElementById("legCoastHalong");
  const maskPathPqc = document.getElementById("maskPathPqc");
  const maskPathHan = document.getElementById("maskPathHan");

  const mapMover = document.getElementById("mapMover");
  const mapMoverRotator = document.getElementById("mapMoverRotator");
  const iconPlane = document.getElementById("iconPlane");
  const iconVan = document.getElementById("iconVan");
  const iconShip = document.getElementById("iconShip");

  const statusLabel = document.getElementById("routeStatusLabel");
  const modePill = document.getElementById("routeModePill");
  const toggleBtn = document.getElementById("routeToggleBtn");
  const replayBtn = document.getElementById("routeReplayBtn");
  const legendItems = Array.from(document.querySelectorAll("#legendStops li[data-leg-item]"));
  const stopButtons = Array.from(document.querySelectorAll("#legendStops button[data-leg]"));
  const mapNodes = Array.from(document.querySelectorAll("#vietnamRouteSvg .route-node[data-stop]"));

  if (!legRoadSouth || !legFlightPqc || !legFlightHan || !legCoastHalong || !mapMover) {
    return;
  }

  const legs = [
    {
      pathEl: legRoadSouth,
      revealEl: legRoadSouth,
      mode: "van",
      modePill: "🚐 Private Van",
      hud: "Leg 1 of 4 • Ho Chi Minh & Cu Chi (16-Seater Van)",
      durationMs: 2400,
      dwellMs: 650,
    },
    {
      pathEl: legFlightPqc,
      revealEl: maskPathPqc || legFlightPqc,
      mode: "plane",
      modePill: "✈️ Flight SGN → PQC",
      hud: "Leg 2 of 4 • Domestic Flight to Phu Quoc Island",
      durationMs: 2900,
      dwellMs: 750,
    },
    {
      pathEl: legFlightHan,
      revealEl: maskPathHan || legFlightHan,
      mode: "plane",
      modePill: "✈️ Flight PQC → HAN",
      hud: "Leg 3 of 4 • Northbound Flight to Ha Noi",
      durationMs: 4200,
      dwellMs: 750,
    },
    {
      pathEl: legCoastHalong,
      revealEl: legCoastHalong,
      mode: "van-ship",
      modePill: "🚐 Van & 🚢 Cruise",
      hud: "Leg 4 of 4 • Ha Noi Drive & Apollo Cruise at Ha Long Bay",
      durationMs: 2500,
      dwellMs: 1300,
    },
  ];

  // Measure path lengths once SVG is rendered
  legs.forEach((leg) => {
    leg.len = typeof leg.pathEl.getTotalLength === "function" ? leg.pathEl.getTotalLength() : 100;
    leg.revealLen = typeof leg.revealEl.getTotalLength === "function" ? leg.revealEl.getTotalLength() : leg.len;
    leg.revealEl.style.strokeDasharray = `${leg.revealLen}`;
    leg.revealEl.style.strokeDashoffset = `${leg.revealLen}`;
  });

  const easeInOutSine = (t) => 0.5 - Math.cos(Math.PI * t) / 2;

  function setGlyph(glyphType, angleDeg) {
    if (iconPlane) iconPlane.style.display = glyphType === "plane" ? "block" : "none";
    if (iconVan) iconVan.style.display = glyphType === "van" ? "block" : "none";
    if (iconShip) iconShip.style.display = glyphType === "ship" ? "block" : "none";
    if (mapMoverRotator) {
      mapMoverRotator.setAttribute("transform", `rotate(${glyphType === "plane" ? angleDeg.toFixed(1) : 0})`);
    }
  }

  function renderFrame(activeLegIdx, moveProgress) {
    const leg = legs[activeLegIdx];
    const eased = easeInOutSine(Math.min(1, Math.max(0, moveProgress)));

    // Reveal completed legs fully, zero upcoming legs, draw current leg cleanly
    legs.forEach((item, idx) => {
      let drawPct = 0;
      if (idx < activeLegIdx) drawPct = 1;
      else if (idx === activeLegIdx) drawPct = eased;
      item.revealEl.style.strokeDashoffset = `${(item.revealLen * (1 - drawPct)).toFixed(2)}`;
    });

    // Position and orient vehicle marker along active leg
    const dist = leg.len * eased;
    const pt = leg.pathEl.getPointAtLength(dist);
    const delta = Math.max(2, leg.len * 0.015);
    const ptA = leg.pathEl.getPointAtLength(Math.max(0, dist - delta));
    const ptB = leg.pathEl.getPointAtLength(Math.min(leg.len, dist + delta));
    const angleDeg = (Math.atan2(ptB.y - ptA.y, ptB.x - ptA.x) * 180) / Math.PI;

    mapMover.setAttribute("transform", `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);

    let glyph = leg.mode;
    if (leg.mode === "van-ship") {
      glyph = eased > 0.55 ? "ship" : "van";
    }
    setGlyph(glyph, angleDeg);

    // Sync HUD, mode pill, map stop nodes, and legend cards
    if (statusLabel && statusLabel.textContent !== leg.hud) {
      statusLabel.textContent = leg.hud;
    }
    if (modePill && modePill.textContent !== leg.modePill) {
      modePill.textContent = leg.modePill;
    }

    mapNodes.forEach((node) => {
      const stopIdx = Number(node.getAttribute("data-stop"));
      node.classList.toggle("is-active", stopIdx === activeLegIdx);
      node.classList.toggle("is-reached", stopIdx < activeLegIdx || (stopIdx === activeLegIdx && eased > 0.92));
    });

    legendItems.forEach((li, idx) => {
      li.classList.toggle("is-active", idx === activeLegIdx);
      li.classList.toggle("is-done", idx < activeLegIdx);
      const barFill = li.querySelector(".legend-leg-fill");
      if (barFill) {
        const w = idx < activeLegIdx ? 100 : idx === activeLegIdx ? eased * 100 : 0;
        barFill.style.width = `${w.toFixed(1)}%`;
      }
    });
  }

  // Timeline timeline helpers across all 4 legs
  const totalCycleMs = legs.reduce((sum, l) => sum + l.durationMs + l.dwellMs, 0);
  const legStartMs = [];
  let acc = 0;
  for (const l of legs) {
    legStartMs.push(acc);
    acc += l.durationMs + l.dwellMs;
  }

  let elapsedMs = 0;
  let lastTs = null;
  let rafId = null;
  let isPlaying = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let isInView = false;

  function renderAtElapsed(ms) {
    const wrapped = ((ms % totalCycleMs) + totalCycleMs) % totalCycleMs;
    for (let i = 0; i < legs.length; i++) {
      const start = legStartMs[i];
      const legTotal = legs[i].durationMs + legs[i].dwellMs;
      if (wrapped < start + legTotal || i === legs.length - 1) {
        const local = wrapped - start;
        const moveProgress = Math.min(1, local / legs[i].durationMs);
        renderFrame(i, moveProgress);
        break;
      }
    }
  }

  function updateToggleUi() {
    if (!toggleBtn) return;
    toggleBtn.textContent = isPlaying ? "⏸ Pause Route" : "▶ Play Route";
    toggleBtn.setAttribute("aria-pressed", String(!isPlaying));
  }

  function tick(ts) {
    if (!isPlaying || !isInView) {
      lastTs = null;
      rafId = null;
      return;
    }
    if (lastTs !== null) {
      const dt = Math.min(80, ts - lastTs);
      elapsedMs = (elapsedMs + dt) % totalCycleMs;
    }
    lastTs = ts;
    renderAtElapsed(elapsedMs);
    rafId = window.requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (isPlaying && isInView && rafId === null) {
      lastTs = null;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  // Controls
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      isPlaying = !isPlaying;
      updateToggleUi();
      if (isPlaying) {
        isInView = true;
        ensureLoop();
      } else if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      elapsedMs = 0;
      renderAtElapsed(0);
      isPlaying = true;
      isInView = true;
      updateToggleUi();
      ensureLoop();
    });
  }

  stopButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetLeg = Number(btn.getAttribute("data-leg"));
      if (Number.isNaN(targetLeg) || !legs[targetLeg]) return;
      elapsedMs = legStartMs[targetLeg];
      renderAtElapsed(elapsedMs);
      isPlaying = true;
      isInView = true;
      updateToggleUi();
      ensureLoop();
    });
  });

  // Start smoothly when map scrolls into view
  let hasStarted = false;
  const mapObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        isInView = entry.isIntersecting;
        if (isInView) {
          routeMap.classList.add("is-drawn");
          if (!hasStarted) {
            hasStarted = true;
            elapsedMs = 0;
          }
          ensureLoop();
        }
      });
    },
    { threshold: 0.2 }
  );
  mapObserver.observe(routeMap);

  // Initial state render (shows full completed state under reduced motion, or start of Leg 1 otherwise)
  if (!isPlaying) {
    renderFrame(3, 1);
  } else {
    renderAtElapsed(0);
  }
  updateToggleUi();
})();

// 3. Scroll-Driven Flight & Bus Progress Bar + Vertical Timeline Mover
const journeyBar = document.querySelector(".scroll-journey-bar");
const journeyFill = document.getElementById("journeyFill");
const scrollVehicle = document.getElementById("scrollVehicle");
const vehicleIcon = document.getElementById("vehicleIcon");
const vehicleLabel = document.getElementById("vehicleLabel");

const daysContainer = document.getElementById("daysContainer");
const daysRailFill = document.getElementById("daysRailFill");
const daysRailMover = document.getElementById("daysRailMover");
const dayCards = Array.from(document.querySelectorAll(".day[data-mode]"));

function updateScrollJourney() {
  const scrollTop = window.scrollY || window.pageYOffset;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const pageProgress = Math.min(1, Math.max(0, scrollTop / maxScroll));
  const pct = (pageProgress * 100).toFixed(2);

  if (journeyBar) {
    journeyBar.classList.toggle("is-active", scrollTop > 140);
  }
  if (journeyFill) {
    journeyFill.style.width = `${pct}%`;
  }
  if (scrollVehicle) {
    scrollVehicle.style.left = `${pct}%`;
  }

  // Determine current leg/vehicle from page progress or active day card
  let activeMode = "flight";
  let activeStep = "Ho Chi Minh • Vietnam";

  if (pageProgress < 0.25) {
    activeMode = "bus";
    activeStep = "Ho Chi Minh • 16-Seater";
  } else if (pageProgress < 0.48) {
    activeMode = "flight";
    activeStep = "Flight → Phu Quoc";
  } else if (pageProgress < 0.68) {
    activeMode = "flight";
    activeStep = "Flight → Ha Noi";
  } else if (pageProgress < 0.86) {
    activeMode = "bus";
    activeStep = "Ha Long Bay Cruise";
  } else {
    activeMode = "flight";
    activeStep = "Departure Home";
  }

  // Sync precisely with whichever Day card is near viewport center
  const viewportMid = window.innerHeight * 0.45;
  for (const card of dayCards) {
    const rect = card.getBoundingClientRect();
    if (rect.top <= viewportMid && rect.bottom >= viewportMid) {
      activeMode = card.getAttribute("data-mode") || activeMode;
      activeStep = card.getAttribute("data-step") || activeStep;
      break;
    }
  }

  const iconChar = activeMode === "flight" ? "✈️" : "🚐";
  if (vehicleIcon) vehicleIcon.textContent = iconChar;
  if (vehicleLabel) vehicleLabel.textContent = activeStep;
  if (daysRailMover) daysRailMover.textContent = iconChar;

  // Update vertical rail & mover based on #daysContainer scroll progress
  if (daysContainer && daysRailFill && daysRailMover) {
    const rect = daysContainer.getBoundingClientRect();
    const total = rect.height - window.innerHeight * 0.35;
    const raw = (window.innerHeight * 0.45 - rect.top) / Math.max(1, total);
    const daysProgress = Math.min(1, Math.max(0, raw));
    const daysPct = (daysProgress * 100).toFixed(2);

    daysRailFill.style.height = `${daysPct}%`;
    daysRailMover.style.top = `${daysPct}%`;
  }
}

let ticking = false;
window.addEventListener(
  "scroll",
  () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        updateScrollJourney();
        ticking = false;
      });
      ticking = true;
    }
  },
  { passive: true }
);
window.addEventListener("resize", updateScrollJourney, { passive: true });
updateScrollJourney();

// 4. Interactive Packing Checklist persisted in localStorage
const checklist = document.querySelector("[data-checklist]");
const STORAGE_KEY = "tripwithuz-checklist:/";

if (checklist) {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    saved = {};
  }

  const checkboxes = checklist.querySelectorAll('input[type="checkbox"][data-key]');
  checkboxes.forEach((box) => {
    const key = box.getAttribute("data-key");
    if (key && saved[key]) {
      box.checked = true;
    }

    box.addEventListener("change", () => {
      if (!key) return;
      saved[key] = box.checked;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      } catch {
        // Ignore storage quota errors
      }
    });
  });
}
