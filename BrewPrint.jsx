import React, { useState, useMemo, useEffect } from "react";
import {
  Coffee, Droplet, Thermometer, Settings2, Scale, Sparkles,
  AlertTriangle, ArrowRight, Timer, RotateCcw, Check, Wind,
  ChevronRight, Beaker, Zap, FlaskConical, Filter as FilterIcon,
  Sun, Moon, Contrast, Bookmark, BookmarkCheck, Share2, Pencil,
  Trash2, Inbox, Library, Link2, Download, X, ChevronDown, Users,
  Mail, MessageCircle, Camera, Upload, ScanLine, Loader2, ImageOff,
  PlayCircle, PauseCircle, Star, Pause, Play, SkipForward, RotateCw,
} from "lucide-react";

// ----------------------------- Static data -----------------------------

const ROASTS = ["Light", "Medium-Light", "Medium", "Medium-Dark", "Dark"];

const ORIGINS = ["Ethiopia", "Colombia", "Kenya", "Indonesia", "Guatemala", "Brazil", "Philippines", "Taiwan", "China", "Vietnam"];

const FLAVORS = ["Fruity", "Floral", "Chocolatey", "Nutty", "Earthy", "Citrus", "Caramel", "Spicy", "Berry", "Stone Fruit", "Tropical", "Winey", "Honey", "Tea-like", "Herbal", "Boozy"];

const WATER_TYPES = [
  { id: "tww", label: "Distilled + Third Wave", note: "Engineered minerals", ph: 7.2 },
  { id: "mineral", label: "Mineralized / TCA", note: "Balanced minerality", ph: 7.4 },
  { id: "filtered", label: "Filtered / Brita", note: "Reduced chlorine", ph: 7.0 },
  { id: "tap", label: "Tap", note: "Varies by region", ph: 7.6 },
  { id: "distilled", label: "Distilled (pure)", note: "Zero minerals", ph: 7.0 },
];

// grinders with full click/number ranges and a coarseness mapping function.
// Ranges now span the grinder's entire usable scale (espresso → French press).
const GRINDERS = {
  comandante: {
    label: "Comandante C40",
    min: 0, max: 40, step: 1, unit: "clicks", default: 22,
    coarseness: (v, g) => mapCoarseness(v, g.min, g.max),
  },
  jxpro: {
    label: "1Zpresso JX-Pro / K-Ultra",
    min: 0, max: 12.0, step: 0.1, unit: "numbers", default: 5.6,
    coarseness: (v, g) => mapCoarseness(v, g.min, g.max),
  },
  jmax: {
    label: "1Zpresso J-Max / K-Max",
    min: 0, max: 9.0, step: 0.1, unit: "numbers", default: 4.0,
    coarseness: (v, g) => mapCoarseness(v, g.min, g.max),
  },
  timemore: {
    label: "Timemore Chestnut C2 / C3",
    min: 0, max: 36, step: 1, unit: "clicks", default: 18,
    coarseness: (v, g) => mapCoarseness(v, g.min, g.max),
  },
  kingrinder: {
    label: "Kingrinder K6 / P2",
    min: 0, max: 90, step: 1, unit: "clicks", default: 55,
    coarseness: (v, g) => mapCoarseness(v, g.min, g.max),
  },
  ode: {
    label: "Fellow Ode Gen 1/2 (electric)",
    min: 1, max: 11, step: 1, unit: "setting", default: 6,
    coarseness: (v, g) => mapCoarseness(v, g.min, g.max),
  },
  generic: {
    label: "Generic / Other (microns)",
    min: 200, max: 1200, step: 10, unit: "µm", default: 700,
    coarseness: (v, g) => mapCoarseness(v, g.min, g.max),
  },
};

// Drippers / brewers. `family` drives recipe structure; ideal grind index 0-4.
const DRIPPERS = {
  v60: { label: "Hario V60", family: "conical", idealGrind: 1, note: "Fast, clarity-forward" },
  kalita: { label: "Kalita Wave", family: "flatbed", idealGrind: 2, note: "Even, forgiving bed" },
  origami: { label: "Origami", family: "conical", idealGrind: 1, note: "Flat or cone capable" },
  chemex: { label: "Chemex", family: "flatbed", idealGrind: 3, note: "Thick paper, clean cup" },
  aeropress: { label: "AeroPress", family: "immersion", idealGrind: 1, note: "Immersion + press" },
  aeropress_inv: { label: "AeroPress (Inverted)", family: "immersion", idealGrind: 1, note: "Full steep control" },
  clever: { label: "Clever Dripper", family: "steep", idealGrind: 2, steepMin: 2.5, note: "Steep then release — full immersion" },
  immersion: { label: "Immersion Dripper (Generic)", family: "steep", idealGrind: 2, steepMin: 3, note: "Steeps a few minutes, then drains" },
  switch: { label: "Hario Switch", family: "steep", idealGrind: 2, steepMin: 2, note: "Immersion then percolation" },
  flat: { label: "Flat-bottom (Generic)", family: "flatbed", idealGrind: 2, note: "Stable extraction" },
};

// Filter papers. `flow` shifts grind/agitation guidance; null = "if ever / none".
const FILTERS = {
  none: { label: "None / If ever", flow: 0, note: "Metal or no filter" },
  hario_white: { label: "Hario Tabbed (White)", flow: 1, note: "Bleached, neutral" },
  hario_nat: { label: "Hario (Natural)", flow: -1, note: "Slower, slight paper taste" },
  cafec_abaca: { label: "CAFEC Abaca", flow: 2, note: "Fast flow, high clarity" },
  cafec_t90: { label: "CAFEC T-90 / Light", flow: 2, note: "Tuned for light roast" },
  kalita_wave: { label: "Kalita Wave paper", flow: 0, note: "Crimped, even bed" },
  chemex_paper: { label: "Chemex bonded", flow: -2, note: "Thick, very slow" },
  aeropress_paper: { label: "AeroPress paper", flow: 0, note: "Standard micro-filter" },
  aeropress_metal: { label: "AeroPress metal", flow: 2, note: "More body & oils" },
};

const COARSE_LABELS = ["Fine", "Medium-Fine", "Medium", "Medium-Coarse", "Coarse"];
const MICRON_RANGES = ["400–600µm", "550–700µm", "650–800µm", "750–900µm", "900–1100µm"];

function mapCoarseness(v, min, max) {
  const pct = (v - min) / (max - min);
  const idx = Math.min(4, Math.max(0, Math.floor(pct * 5)));
  return { idx, label: COARSE_LABELS[idx], micron: MICRON_RANGES[idx] };
}

// ----------------------------- Helpers -----------------------------

const round = (n, d = 1) => {
  const f = Math.pow(10, d);
  return Math.round(n * f) / f;
};

const cToF = (c) => round((c * 9) / 5 + 32, 0);

function titleCase(s) {
  return String(s).trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

// ----------------------------- Haptics -----------------------------
// Light wrapper around the Vibration API (works on most Android browsers;
// iOS Safari ignores it silently, which is fine).
function haptic(kind = "tick") {
  try {
    if (typeof navigator === "undefined" || !navigator.vibrate) return;
    const patterns = { tick: 8, soft: 12, bump: 18, success: [10, 40, 18], step: [14, 30, 14], chime: [20, 100, 20, 100, 30, 140, 40] };
    navigator.vibrate(patterns[kind] || 8);
  } catch { /* no-op */ }
}

// ----------------------------- Color coding -----------------------------
// Each option type gets an iridescent hue. Used for the glass buttons.
const ORIGIN_COLORS = {
  Ethiopia: "#E0457B", Colombia: "#F2A900", Kenya: "#C8102E", Indonesia: "#2E8B57",
  Guatemala: "#4F9DDE", Brazil: "#009C3B", Rwanda: "#00A1DE", "Costa Rica": "#1E90FF",
  Panama: "#6A5ACD", Honduras: "#18A0DB", Peru: "#D91023", Yemen: "#B08D57",
  Philippines: "#0038A8", Taiwan: "#1AA39C", China: "#D4AF37", Vietnam: "#DA251D",
  default: "#8A8AF0",
};
const FLAVOR_COLORS = {
  Fruity: "#FF4D6D", Floral: "#D66BB0", Chocolatey: "#7B4B2A", Nutty: "#C8915B",
  Earthy: "#6E7B4F", Citrus: "#F6A609", Caramel: "#D98324", Spicy: "#D7452B",
  Berry: "#B5179E", "Stone Fruit": "#FF8C42", Tropical: "#F9C80E", Winey: "#7B2D43",
  Honey: "#E6A817", "Tea-like": "#5FA86A", Herbal: "#4C9A6B", Boozy: "#9A4B8F",
  default: "#C66BB0",
};
const ROAST_COLORS = {
  Light: "#D9A865", "Medium-Light": "#C08A4A", Medium: "#9B6438",
  "Medium-Dark": "#6E4327", Dark: "#43281A",
};

// ----------------------------- Bean facts -----------------------------
// Quick, friendly facts shown only for scanned/photographed beans.
const ORIGIN_FACTS = {
  Ethiopia: "Coffee's birthplace. Ethiopian heirloom varieties are famous for bright, tea-like florals and berry notes.",
  Colombia: "Grown across high Andean slopes; reliably balanced, sweet, and clean with a medium body.",
  Kenya: "Volcanic soils and SL28/SL34 varieties give Kenyans their signature blackcurrant and bright acidity.",
  Indonesia: "Often wet-hulled (Giling Basah), giving earthy, syrupy, low-acid cups — think Sumatra Mandheling.",
  Guatemala: "Volcanic highlands like Antigua yield cocoa-rich, gently spiced, full-bodied coffees.",
  Brazil: "The world's largest producer; nutty, chocolatey, low-acid beans that anchor most espresso blends.",
  Rwanda: "High-altitude bourbon varieties with floral sweetness and a silky, jammy body.",
  "Costa Rica": "Honey-process pioneers; clean, crisp, with bright stone-fruit and caramel sweetness.",
  Panama: "Home of prized Gesha — explosively floral, jasmine-and-bergamot aromatics.",
  Yemen: "Ancient, wild, mountain-grown coffee with wine-like, dried-fruit, and spice complexity.",
};
const PROCESS_FACTS = {
  washed: "Washed (wet) process strips the fruit before drying — cleaner, brighter, more transparent acidity.",
  natural: "Natural (dry) process dries the whole cherry — heavier body, big fruit, and a wilder sweetness.",
  honey: "Honey process leaves some sticky mucilage on the bean — a sweet middle ground between washed and natural.",
  anaerobic: "Anaerobic fermentation seals cherries without oxygen — funky, boozy, intensely fruity results.",
  "wet-hulled": "Wet-hulled (Giling Basah) is common in Indonesia — earthy, full-bodied, low-acid character.",
};

function beanFacts(extra) {
  if (!extra) return [];
  const out = [];
  if (extra.origin && ORIGIN_FACTS[extra.origin]) out.push(ORIGIN_FACTS[extra.origin]);
  if (extra.process) {
    const key = String(extra.process).toLowerCase();
    for (const k of Object.keys(PROCESS_FACTS)) {
      if (key.includes(k)) { out.push(PROCESS_FACTS[k]); break; }
    }
  }
  if (extra.variety) out.push(`Variety: ${extra.variety}. Variety shapes a coffee's structure and aromatic ceiling as much as where it's grown.`);
  return out;
}

// ----------------------------- Bean preset + rationale -----------------------------
// Given the bean profile, returns a short note explaining the default choices.
function presetNote(state) {
  const isLight = state.roast === "Light" || state.roast === "Medium-Light";
  const isDark = state.roast === "Dark" || state.roast === "Medium-Dark";
  const bright = (state.flavors || []).some((f) => ["Floral", "Fruity", "Citrus"].includes(f));
  if (isLight && bright) {
    return "Light, floral beans are dense and acidity-forward, so the preset uses hotter water (≈94°C), a touch coarser grind, and a multi-pour structure to tease out delicate aromatics without harshness.";
  }
  if (isLight) {
    return "Light roasts need more energy to extract fully — the preset leans on a higher temperature (≈93°C) and a steady pour to build sweetness.";
  }
  if (isDark) {
    return "Dark roasts are soluble and bitter-prone, so the preset drops the temperature (≈89°C) and keeps agitation low to protect the cup from over-extraction.";
  }
  return "A balanced medium roast takes a middle path: ≈92°C water and an even three-pour rhythm for a repeatable, well-rounded extraction.";
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// ----------------------------- Persistence layer -----------------------------
// Uses the artifact key-value store when available; otherwise falls back to
// localStorage (so saved recipes persist on a real website), then in-memory.

const memStore = {};
const hasStore = typeof window !== "undefined" && window.storage;
const hasLocal = (() => {
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    const k = "__cuppicat_test__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
})();

async function storeGet(key) {
  if (hasStore) {
    try {
      const r = await window.storage.get(key);
      return r ? JSON.parse(r.value) : null;
    } catch {
      return null;
    }
  }
  if (hasLocal) {
    try {
      const v = window.localStorage.getItem(key);
      return v ? JSON.parse(v) : null;
    } catch {
      return null;
    }
  }
  return memStore[key] ?? null;
}
async function storeSet(key, value) {
  if (hasStore) {
    try {
      await window.storage.set(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  if (hasLocal) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  memStore[key] = value;
  return true;
}

const SAVED_KEY = "brewprint:saved";
const INBOX_KEY = "brewprint:inbox";

const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

// The full bean/water/grind input set + chosen overrides that define a recipe.
function captureInputs(s) {
  return {
    roast: s.roast, origin: s.origin, flavors: s.flavors,
    temp: s.temp, waterType: s.waterType, ph: s.ph,
    grinder: s.grinder, grind: s.grind,
    dripper: s.dripper, filter: s.filter,
    ratio: s.ratio, dose: s.dose, water: s.water,
  };
}

// ----------------------------- Share encoding -----------------------------
// Compact, URL-safe payload so a recipe travels in a single link.

function encodeShare(record) {
  try {
    const payload = { n: record.name, by: record.by || "a friend", i: record.inputs };
    const json = JSON.stringify(payload);
    const b64 = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return b64;
  } catch {
    return "";
  }
}

function decodeShare(code) {
  try {
    const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(atob(b64)));
    const p = JSON.parse(json);
    if (!p || !p.i) return null;
    return { name: p.n || "Shared recipe", by: p.by || "a friend", inputs: p.i };
  } catch {
    return null;
  }
}

function buildShareLink(record) {
  const code = encodeShare(record);
  const base = typeof window !== "undefined" && window.location
    ? window.location.origin + window.location.pathname
    : "https://brewprint.app";
  return `${base}?r=${code}`;
}

function shareText(record) {
  const i = record.inputs;
  const g = GRINDERS[i.grinder];
  return `🐱 ${record.name} — CuppiCat recipe\n${i.roast} roast · ${i.origin}\n1:${i.ratio} · ${i.dose}g coffee / ${i.water}g water · ${i.temp}°C\nGrind: ${i.grind} ${g ? g.unit : ""} · ${DRIPPERS[i.dripper]?.label || i.dripper}`;
}


// ----------------------------- Recipe engine -----------------------------

function buildRecipe(state, override = {}) {
  const grinder = GRINDERS[state.grinder];
  let temp = override.temp ?? state.temp; // celsius
  let grind = override.grind ?? state.grind;
  let ratio = override.ratio ?? state.ratio;
  const dose = round(state.water / ratio, 1);
  const water = state.water;

  const dripper = DRIPPERS[state.dripper] || DRIPPERS.v60;
  const filter = FILTERS[state.filter] || FILTERS.none;
  const isImmersion = dripper.family === "immersion";
  const isSteep = dripper.family === "steep";

  const isLight = state.roast === "Light" || state.roast === "Medium-Light";
  const isDark = state.roast === "Dark" || state.roast === "Medium-Dark";
  const bright = state.flavors.includes("Floral") || state.flavors.includes("Fruity") || state.flavors.includes("Citrus");

  // base structure
  let pours;
  let agitation;
  let totalTime;
  let steepAlarm = null; // seconds into the brew when steeping ends (for an alarm)

  if (isSteep) {
    // Clever / immersion dripper: add water, steep for minutes, then release.
    const steepSec = Math.round((dripper.steepMin || 3) * 60);
    const bloom = round(dose * 2, 0);
    const drainAt = 30 + steepSec;
    pours = [
      { name: "Bloom", to: bloom, at: 0, note: "Wet all grounds, gentle stir" },
      { name: "Fill", to: water, at: 30, note: "Add the rest of the water to target" },
      { name: "Steep", to: water, at: 45, note: `Cap and let it steep for ~${dripper.steepMin} min` },
      { name: "Release", to: water, at: drainAt, note: "Place on cup / flip switch to drain" },
    ];
    agitation = "One gentle stir after filling, then leave it completely still while it steeps.";
    totalTime = drainAt + 45;
    steepAlarm = drainAt; // alarm when steep finishes and it's time to release
  } else if (isImmersion) {
    // AeroPress / immersion: steep then press, no multi-pour spiral
    const fill = water;
    pours = [
      { name: "Bloom", to: round(dose * 2, 0), at: 0, note: "Saturate grounds, stir 3x" },
      { name: "Fill", to: fill, at: 30, note: "Add remaining water, cap & wait" },
      { name: "Press", to: fill, at: isLight ? 120 : 90, note: "Press slowly, ~30s, stop at hiss" },
    ];
    agitation = isLight
      ? "Stir at bloom and again before the press to lift acidity and sweetness."
      : "Single gentle stir at bloom. Press slowly to keep the cup smooth.";
    totalTime = isLight ? 150 : 120;
  } else if (isLight && bright) {
    // Tetsu-style 5 pour to highlight acidity / sweetness balance
    const bloom = round(dose * 2, 0);
    const remaining = water - bloom;
    const each = round(remaining / 4, 0);
    pours = [
      { name: "Bloom", to: bloom, at: 0, note: "Saturate evenly, swirl gently" },
      { name: "Pour 1", to: bloom + each, at: 45, note: "Slow center spiral" },
      { name: "Pour 2", to: bloom + each * 2, at: 75, note: "Maintain steady stream" },
      { name: "Pour 3", to: bloom + each * 3, at: 105, note: "Outer ring, then center" },
      { name: "Pour 4", to: water, at: 135, note: "Final top-up, no swirl" },
    ];
    agitation = "Gentle swirl after bloom; let the last two pours draw down undisturbed.";
    totalTime = 210;
  } else if (isDark) {
    const bloom = round(dose * 2, 0);
    const mid = round(bloom + (water - bloom) * 0.55, 0);
    pours = [
      { name: "Bloom", to: bloom, at: 0, note: "Light saturation, no swirl" },
      { name: "Pour 1", to: mid, at: 40, note: "Single steady pour to target" },
      { name: "Pour 2", to: water, at: 80, note: "Finish gently to avoid over-agitation" },
    ];
    agitation = "Minimal agitation. Avoid stirring to keep bitterness low.";
    totalTime = 165;
  } else {
    const bloom = round(dose * 2, 0);
    const mid = round(bloom + (water - bloom) * 0.5, 0);
    pours = [
      { name: "Bloom", to: bloom, at: 0, note: "Saturate evenly, one gentle swirl" },
      { name: "Pour 1", to: mid, at: 45, note: "Concentric spiral outward" },
      { name: "Pour 2", to: water, at: 90, note: "Center pour to finish" },
    ];
    agitation = "One swirl after bloom and one after the final pour.";
    totalTime = 180;
  }

  // Assign a diagram "kind" + per-step duration to each pour for the guide.
  const kindFor = (name, i) => {
    const n = name.toLowerCase();
    if (n.includes("bloom")) return "bloom";
    if (n.includes("press")) return "press";
    if (n.includes("steep")) return "steep";
    if (n.includes("release")) return "release";
    if (n.includes("fill")) return "fill";
    if (n.includes("3") || n.includes("ring")) return "ring";
    if (i === pours.length - 1) return "center";
    return "spiral";
  };
  pours = pours.map((p, i) => {
    const next = pours[i + 1];
    const dur = next ? Math.max(5, next.at - p.at) : Math.max(20, totalTime - p.at);
    return { ...p, kind: kindFor(p.name, i), dur };
  });

  // slow papers (Chemex, natural) lengthen draw-down; fast papers shorten it
  if (!isImmersion && filter.flow) {
    totalTime = Math.max(90, totalTime - filter.flow * 8);
  }

  const warnings = [];
  if (state.waterType === "distilled") {
    warnings.push(
      "Pure distilled water lacks the minerals needed for proper extraction. Add a remineralization packet (e.g. Third Wave Water) or expect a flat, hollow cup."
    );
  }
  if (isLight && temp < 93) {
    warnings.push("Light roasts are dense — temps below 93°C may under-develop sweetness.");
  }
  if (isDark && temp > 91) {
    warnings.push("Dark roasts scorch easily — consider dropping below 91°C to curb bitterness.");
  }
  if (filter.flow <= -2 && grinder.coarseness(grind, grinder).idx < 2) {
    warnings.push(`${filter.label} drains slowly — a fine grind here risks a stall and over-extraction. Consider going coarser.`);
  }
  if (filter.id === "chemex_paper" && dripper.family !== "flatbed") {
    // harmless mismatch hint
    warnings.push("Chemex bonded paper is built for the Chemex cone — fit may be loose on other brewers.");
  }

  const coarse = grinder.coarseness(grind, grinder);

  return {
    temp, grind, ratio, dose, water, grinder, coarse, pours, agitation,
    totalTime, warnings, dripper, filter, steepAlarm,
    preset: presetNote({ roast: state.roast, flavors: state.flavors }),
    rationale: isSteep
      ? `Full-immersion steep for the ${dripper.label} — the grounds soak evenly for a few minutes, then drain. An alarm will let you know when the steep is done.`
      : isImmersion
      ? `Immersion steep tuned for the ${dripper.label} — full contact extraction with a controlled press.`
      : isLight && bright
      ? "Multi-pour structure with elevated temperature to draw out delicate florals and acidity."
      : isDark
      ? "Low-temperature, low-agitation flow to suppress bitter compounds in the dark roast."
      : "Balanced three-pour profile tuned for an even, repeatable extraction.",
  };
}

// recommend starting params from bean profile (used on first generate)
function recommendDefaults(state) {
  const isLight = state.roast === "Light" || state.roast === "Medium-Light";
  const isDark = state.roast === "Dark" || state.roast === "Medium-Dark";
  const bright = state.flavors.includes("Floral") || state.flavors.includes("Fruity");
  const grinder = GRINDERS[state.grinder];

  let temp = 92;
  if (isLight && bright) temp = 94;
  else if (isLight) temp = 93;
  else if (isDark) temp = 89;

  // coarser for light/floral, default mid otherwise
  let grind = grinder.default;
  if (isLight && bright) grind = round(Math.min(grinder.max, grinder.default + grinder.step * 2), 1);

  return { temp, grind };
}

// ----------------------------- Small UI atoms -----------------------------

function DotLabel({ children, icon: Icon }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      {Icon && <Icon size={15} strokeWidth={2.25} style={{ color: "var(--ink)" }} />}
      <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--ink)" }}>
        {children}
      </span>
    </div>
  );
}

function Card({ children, className = "" }) {
  return (
    <div className={`bp-card rounded-2xl p-5 ${className}`}>
      {children}
    </div>
  );
}

function Segmented({ options, value, onChange, getLabel, colorMap }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o === value;
        const hue = colorMap ? (colorMap[o] || colorMap.default) : null;
        return (
          <button
            key={o}
            onClick={() => { haptic("tick"); onChange(o); }}
            className="bp-opt px-3 py-1.5 rounded-full text-xs font-medium border transition-all"
            data-active={active ? "1" : "0"}
            style={hue ? {
              "--opt": hue,
              background: active ? `linear-gradient(135deg, ${hue}, ${hue}cc)` : `${hue}1a`,
              borderColor: active ? hue : `${hue}55`,
              color: active ? "#fff" : "var(--ink)",
              boxShadow: active ? `0 4px 14px -4px ${hue}aa, inset 0 1px 0 rgba(255,255,255,0.4)` : "none",
            } : undefined}
          >
            {getLabel ? getLabel(o) : o}
          </button>
        );
      })}
    </div>
  );
}

function Tag({ label, active, onClick, hue }) {
  return (
    <button
      onClick={() => { haptic("tick"); onClick && onClick(); }}
      className="bp-opt px-3 py-1.5 rounded-full text-xs font-medium border transition-all"
      data-active={active ? "1" : "0"}
      style={hue ? {
        background: active ? `linear-gradient(135deg, ${hue}, ${hue}cc)` : `${hue}1a`,
        borderColor: active ? hue : `${hue}55`,
        color: active ? "#fff" : "var(--ink)",
        boxShadow: active ? `0 4px 14px -4px ${hue}aa, inset 0 1px 0 rgba(255,255,255,0.4)` : "none",
      } : undefined}
    >
      {label}
    </button>
  );
}

function Slider({ min, max, step, value, onChange, accent = false }) {
  const pct = ((value - min) / (max - min)) * 100;
  // iridescent gradient fill
  const fill = accent
    ? `linear-gradient(90deg, #FF2D6F, #FF7A3D ${pct}%)`
    : `linear-gradient(90deg, #7B61FF, #4FC3F7 35%, #34E0C0 ${pct}%)`;
  return (
    <div className="bp-slider-wrap">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => { haptic("tick"); onChange(parseFloat(e.target.value)); }}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer bp-slider"
        style={{
          background: `linear-gradient(to right, transparent 0%, transparent ${pct}%, var(--track) ${pct}%, var(--track) 100%), ${fill}`,
          backgroundClip: "padding-box",
        }}
      />
    </div>
  );
}

// ----------------------------- Grind dial -----------------------------
// Rotary dial: drag (or use the +/- taps) to change the grind setting.
// Buzzes haptically on every step click and snaps to steps.
function GrindDial({ min, max, step, value, unit, onChange }) {
  const steps = Math.round((max - min) / step);
  const idx = Math.round((value - min) / step);
  const frac = steps ? idx / steps : 0;
  // dial sweeps 270° (from -135° to +135°)
  const SWEEP = 270, START = -135;
  const angle = START + frac * SWEEP;
  const ref = React.useRef(null);
  const lastIdx = React.useRef(idx);

  const setFromAngle = (deg) => {
    // clamp to sweep
    let a = deg;
    if (a < START) a = START;
    if (a > START + SWEEP) a = START + SWEEP;
    const f = (a - START) / SWEEP;
    const ni = Math.round(f * steps);
    const nv = round(min + ni * step, 2);
    if (ni !== lastIdx.current) {
      lastIdx.current = ni;
      haptic("tick");
    }
    onChange(nv);
  };

  const pointerToAngle = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - cx;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - cy;
    // angle where straight down = 0, matching START at -135 (top-left) sweep
    let deg = Math.atan2(x, -y) * (180 / Math.PI); // 0 = up, + = clockwise... we want bottom gap
    // remap so bottom is the dead zone: rotate so up=0 → use deg directly, sweep -135..135
    setFromAngle(deg);
  };

  React.useEffect(() => { lastIdx.current = idx; }, [idx]);

  const onDown = (e) => {
    e.preventDefault();
    pointerToAngle(e);
    const move = (ev) => pointerToAngle(ev);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("touchend", up);
  };

  const bump = (dir) => {
    const ni = Math.max(0, Math.min(steps, idx + dir));
    if (ni !== idx) { haptic("tick"); onChange(round(min + ni * step, 2)); }
  };

  // tick marks
  const ticks = [];
  const tickCount = Math.min(steps, 36);
  for (let i = 0; i <= tickCount; i++) {
    const f = i / tickCount;
    const a = (START + f * SWEEP) * (Math.PI / 180);
    const on = f <= frac + 0.001;
    const r1 = 38, r2 = on ? 30 : 33;
    const x1 = 50 + r1 * Math.sin(a), y1 = 50 - r1 * Math.cos(a);
    const x2 = 50 + r2 * Math.sin(a), y2 = 50 - r2 * Math.cos(a);
    ticks.push(
      <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={on ? "url(#dialgrad)" : "var(--track)"} strokeWidth={on ? 2.4 : 1.6} strokeLinecap="round" />
    );
  }
  const knobA = angle * (Math.PI / 180);
  const kx = 50 + 22 * Math.sin(knobA), ky = 50 - 22 * Math.cos(knobA);

  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => bump(-1)} aria-label="Finer"
        className="w-9 h-9 rounded-full bp-surface border bp-border flex items-center justify-center shrink-0 text-lg font-bold" style={{ color: "var(--ink)" }}>−</button>

      <div
        ref={ref}
        onPointerDown={onDown}
        onTouchStart={onDown}
        className="relative cursor-grab active:cursor-grabbing select-none mx-auto"
        style={{ width: 132, height: 132, touchAction: "none" }}
      >
        <svg viewBox="0 0 100 100" width="132" height="132" style={{ display: "block" }}>
          <defs>
            <linearGradient id="dialgrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A06BFF" />
              <stop offset="50%" stopColor="#4FC3F7" />
              <stop offset="100%" stopColor="#34E0C0" />
            </linearGradient>
            <radialGradient id="dialface" cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
              <stop offset="55%" stopColor="rgba(245,247,252,0.9)" />
              <stop offset="100%" stopColor="rgba(225,232,245,0.95)" />
            </radialGradient>
          </defs>
          {ticks}
          {/* glossy face */}
          <circle cx="50" cy="50" r="26" fill="url(#dialface)" stroke="var(--border)" strokeWidth="1" />
          <circle cx="50" cy="50" r="26" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.6" />
          {/* value */}
          <text x="50" y="49" textAnchor="middle" fontSize="15" fontWeight="700" fill="#222">{value}</text>
          <text x="50" y="60" textAnchor="middle" fontSize="6.5" fill="#888" style={{ textTransform: "uppercase", letterSpacing: "1px" }}>{unit}</text>
          {/* knob indicator */}
          <circle cx={kx} cy={ky} r="3.4" fill="url(#dialgrad)" stroke="#fff" strokeWidth="1.2" />
        </svg>
      </div>

      <button type="button" onClick={() => bump(1)} aria-label="Coarser"
        className="w-9 h-9 rounded-full bp-surface border bp-border flex items-center justify-center shrink-0 text-lg font-bold" style={{ color: "var(--ink)" }}>+</button>
    </div>
  );
}

// ----------------------------- Grind dial end -----------------------------


export default function BrewPrint() {
  const [roast, setRoast] = useState("Light");
  const [origin, setOrigin] = useState("Ethiopia");
  const [flavors, setFlavors] = useState(["Floral", "Fruity"]);
  const [nicheFlavor, setNicheFlavor] = useState("");

  const [useCelsius, setUseCelsius] = useState(true);
  const [temp, setTemp] = useState(94);
  const [waterType, setWaterType] = useState("tww");
  const [showPh, setShowPh] = useState(false);
  const [ph, setPh] = useState(7.0);

  const [grinder, setGrinder] = useState("comandante");
  const [grind, setGrind] = useState(GRINDERS.comandante.default);

  const [dripper, setDripper] = useState("v60");
  const [filter, setFilter] = useState("hario_white");

  const [theme, setTheme] = useState("light"); // light | dark | mix
  const [loading, setLoading] = useState(false);

  const [ratio, setRatio] = useState(16.0);
  const [dose, setDose] = useState(20);
  const [water, setWater] = useState(320);
  const [lastEdited, setLastEdited] = useState("water"); // which field is "free"

  const [recipe, setRecipe] = useState(null);
  const [v2, setV2] = useState(null);
  const [feedback, setFeedback] = useState({ extraction: null, body: null });
  const [guideRecipe, setGuideRecipe] = useState(null); // recipe currently in pour guide
  const [rating, setRating] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);

  // ---- library / inbox / sharing ----
  const [saved, setSaved] = useState([]);          // recipes I've saved
  const [inbox, setInbox] = useState([]);          // recipes received from friends
  const [showLibrary, setShowLibrary] = useState(false);
  const [showInbox, setShowInbox] = useState(false);
  const [editingId, setEditingId] = useState(null); // id of saved recipe being edited
  const [shareTarget, setShareTarget] = useState(null); // record open in share sheet
  const [pendingSave, setPendingSave] = useState(null); // {name, inputs, existing} awaiting decision
  const [toast, setToast] = useState(null);

  // ---- coffee-label scan ----
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [scanPreview, setScanPreview] = useState(null);
  const [scanExtra, setScanExtra] = useState(null); // {origin, process, variety, notes, confidence}
  const [manualMode, setManualMode] = useState(false);
  const [originList, setOriginList] = useState(ORIGINS);
  const [scanDebug, setScanDebug] = useState("");
  // Personal Anthropic API key (bring-your-own), stored only on this device.
  const [apiKey, setApiKeyState] = useState(() => {
    try { return (typeof window !== "undefined" && window.localStorage.getItem("cuppicat:apikey")) || ""; }
    catch { return ""; }
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const setApiKey = (v) => {
    setApiKeyState(v);
    try { if (typeof window !== "undefined") window.localStorage.setItem("cuppicat:apikey", v || ""); }
    catch { /* ignore */ }
  };
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [cameraErr, setCameraErr] = useState(null);
  const videoRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const cameraInputRef = React.useRef(null);
  const fileInputRef = React.useRef(null);

  function ensureOrigin(name) {
    setOriginList((prev) => (prev.some((o) => o.toLowerCase() === name.toLowerCase()) ? prev : [name, ...prev]));
  }

  // Parallax background layers
  const bgFineRef = React.useRef(null);
  const bgCoarseRef = React.useRef(null);
  const bgGlowRef = React.useRef(null);

  useEffect(() => {
    const reduce = typeof window !== "undefined" &&
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    let sy = 0, px = 0, py = 0, raf = 0;
    const apply = () => {
      raf = 0;
      // pearl sheen drifts subtly with scroll/pointer for a glossy feel
      if (bgGlowRef.current)
        bgGlowRef.current.style.transform = `translate3d(${px * 22}px, ${sy * -0.12 + py * 22}px, 0)`;
      // shift sheen hue subtly with scroll position (full cycle every ~2200px)
      const hue = Math.round((sy / 2200) * 360) % 360;
      document.documentElement.style.setProperty("--scrollHue", `${hue}deg`);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(apply); };
    const onScroll = () => { sy = window.scrollY || 0; schedule(); };
    const onPointer = (e) => {
      const w = window.innerWidth || 1, h = window.innerHeight || 1;
      px = (e.clientX / w - 0.5);   // -0.5..0.5
      py = (e.clientY / h - 0.5);
      schedule();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    apply();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Paste an image anywhere to scan it (desktop convenience).
  useEffect(() => {
    const onPaste = (e) => {
      if (scanning) return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf("image") === 0) {
          const f = items[i].getAsFile();
          if (f) { scanLabel(f); break; }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [scanning]);

  // Stop any live camera stream when unmounting.
  useEffect(() => {
    return () => {
      if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
    };
  }, [cameraStream]);

  // Attach the live stream to the video element once the modal is mounted.
  useEffect(() => {
    if (cameraOpen && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen, cameraStream]);

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }

  // Load saved + inbox on mount, and ingest any ?r= shared link.
  useEffect(() => {
    (async () => {
      const s = (await storeGet(SAVED_KEY)) || [];
      const inb = (await storeGet(INBOX_KEY)) || [];
      setSaved(s);
      setInbox(inb);

      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("r");
        if (code) {
          const rec = decodeShare(code);
          if (rec) {
            const already = inb.some((x) => encodeShare(x) === code);
            if (!already) {
              const withId = { ...rec, id: uid(), receivedAt: Date.now() };
              const next = [withId, ...inb];
              setInbox(next);
              await storeSet(INBOX_KEY, next);
              setShowInbox(true);
              flash(`New recipe from ${rec.by} added to your inbox`);
            }
          }
        }
      } catch { /* no window/url */ }
    })();
  }, []);

  async function persistSaved(next) {
    setSaved(next);
    await storeSet(SAVED_KEY, next);
  }
  async function persistInbox(next) {
    setInbox(next);
    await storeSet(INBOX_KEY, next);
  }

  const grinderObj = GRINDERS[grinder];
  const coarse = grinderObj.coarseness(grind, grinderObj);

  // Load a recipe's inputs back into the live controls (for view/edit/remix).
  function loadInputs(i) {
    setRoast(i.roast); setOrigin(i.origin); setFlavors(i.flavors || []);
    setTemp(i.temp); setWaterType(i.waterType); if (i.ph != null) setPh(i.ph);
    setGrinder(i.grinder); setGrind(i.grind);
    setDripper(i.dripper); setFilter(i.filter);
    setRatio(i.ratio); setDose(i.dose); setWater(i.water);
  }

  // View a saved/received recipe: load its inputs AND render it immediately
  // using the exact stored values (no re-recommending).
  function viewRecipe(i) {
    loadInputs(i);
    setLoading(false);
    setV2(null);
    setFeedback({ extraction: null, body: null });
    const r = buildRecipe(i, { temp: i.temp, grind: i.grind, ratio: i.ratio });
    setRecipe(r);
    setTimeout(() => {
      document.getElementById("bp-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  // Decide how to save. If a related saved recipe exists, ask the user whether
  // to update it or keep both. Otherwise save straight away.
  function requestSave(name, inputs, originId = null) {
    const finalName = (name || "").trim() || "Untitled brew";
    // find the most relevant existing saved recipe
    const related =
      saved.find((r) => r.id === editingId) ||
      saved.find((r) => r.id === originId) ||
      saved.find((r) => r.name.trim().toLowerCase() === finalName.toLowerCase());

    if (related) {
      setPendingSave({ name: finalName, inputs, existing: related });
    } else {
      doSaveNew(finalName, inputs);
    }
  }

  async function doSaveNew(name, inputs) {
    const rec = { id: uid(), name, inputs, by: "You", savedAt: Date.now() };
    await persistSaved([rec, ...saved]);
    setEditingId(null);
    setPendingSave(null);
    flash("Saved as a new recipe");
    setShowLibrary(true);
  }

  async function doUpdateExisting(id, name, inputs) {
    const next = saved.map((r) =>
      r.id === id ? { ...r, name, inputs, updatedAt: Date.now() } : r
    );
    await persistSaved(next);
    setEditingId(null);
    setPendingSave(null);
    flash("Saved recipe updated");
    setShowLibrary(true);
  }

  // Save the live (V1 / editor) recipe.
  function saveCurrent(name) {
    const inputs = captureInputs({
      roast, origin, flavors, temp, waterType, ph,
      grinder, grind, dripper, filter, ratio, dose, water,
    });
    requestSave(name, inputs, editingId);
  }

  // Save the optimized V2 recipe (uses its adjusted inputs).
  function saveOptimized(name) {
    if (!v2) return;
    requestSave(name, v2.inputs, editingId);
  }

  async function deleteSaved(id) {
    await persistSaved(saved.filter((r) => r.id !== id));
    if (editingId === id) setEditingId(null);
    flash("Recipe removed");
  }

  async function deleteInbox(id) {
    await persistInbox(inbox.filter((r) => r.id !== id));
    flash("Removed from inbox");
  }

  // Save a received recipe into my own library.
  async function keepFromInbox(rec) {
    const copy = { id: uid(), name: rec.name, inputs: rec.inputs, by: rec.by, savedAt: Date.now() };
    await persistSaved([copy, ...saved]);
    flash(`Saved "${rec.name}" to your library`);
    setShowLibrary(true);
  }

  // Native share to any installed app (Messenger, WhatsApp, SMS, Quick Share,
  // social, etc.) via the Web Share API; falls back to copy.
  async function nativeShare(record) {
    const link = buildShareLink(record);
    const text = shareText(record);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `${record.name} · CuppiCat`, text, url: link });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return; // user dismissed
      }
    }
    // no native sheet → open the in-app share panel
    setShareTarget(record);
  }

  async function copyToClipboard(value, label = "Link copied") {
    try {
      await navigator.clipboard.writeText(value);
      flash(label);
    } catch {
      flash("Couldn't copy — select and copy manually");
    }
  }

  // keep ratio/dose/water synchronized
  function syncFrom(field, val) {
    setLastEdited(field);
    if (field === "ratio") {
      const r = val;
      setRatio(r);
      // keep water fixed, recompute dose
      setDose(round(water / r, 1));
    } else if (field === "dose") {
      setDose(val);
      setWater(round(val * ratio, 0));
    } else if (field === "water") {
      setWater(val);
      setDose(round(val / ratio, 1));
    }
  }

  function toggleFlavor(f) {
    haptic("tick");
    setFlavors((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  }

  function addNiche() {
    const v = titleCase(nicheFlavor.trim());
    if (!v) return;
    haptic("soft");
    setFlavors((prev) => (prev.some((x) => x.toLowerCase() === v.toLowerCase()) ? prev : [...prev, v]));
    setNicheFlavor("");
  }

  function onGrinderChange(g) {
    setGrinder(g);
    setGrind(GRINDERS[g].default);
  }

  function generate() {
    const state = { roast, origin, flavors, temp, waterType, grinder, grind, ratio, water, dripper, filter };
    const rec = recommendDefaults(state);
    // apply recommendations to live controls so the user sees them
    setTemp(rec.temp);
    setGrind(rec.grind);
    setLoading(true);
    setRecipe(null);
    setV2(null);
    setFeedback({ extraction: null, body: null });
    // brief pixel-loader moment, then reveal
    setTimeout(() => {
      const r = buildRecipe({ ...state, temp: rec.temp, grind: rec.grind });
      setLoading(false);
      setRecipe(r);
      setTimeout(() => {
        document.getElementById("bp-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }, 1700);
  }

  // Build a recipe straight from a set of inputs (used after a label scan).
  function generateFrom(state) {
    const rec = recommendDefaults(state);
    setTemp(rec.temp);
    setGrind(rec.grind);
    setLoading(true);
    setRecipe(null);
    setV2(null);
    setFeedback({ extraction: null, body: null });
    setTimeout(() => {
      const r = buildRecipe({ ...state, temp: rec.temp, grind: rec.grind });
      setLoading(false);
      setRecipe(r);
      setTimeout(() => {
        document.getElementById("bp-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }, 900);
  }

  // ---- Coffee-label scanning (vision) ----

  // Explicitly request camera access — this triggers the browser's native
  // permission prompt where the frame allows it. Falls back to the file input
  // (which on phones also offers the camera) if the stream is blocked.
  async function requestCamera() {
    setCameraErr(null);
    setScanError(null);
    const md = typeof navigator !== "undefined" && navigator.mediaDevices;
    if (!md || !md.getUserMedia) {
      setScanDebug("getUserMedia unavailable → file input");
      openPicker(true);
      return;
    }
    try {
      setScanDebug("requesting camera permission…");
      const stream = await md.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      setCameraStream(stream);
      setCameraOpen(true);
      setScanDebug("camera permission granted");
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch (err) {
      const name = err && err.name ? err.name : "Error";
      setScanDebug("camera blocked: " + name + " → file input");
      if (name === "NotAllowedError" || name === "SecurityError" || name === "NotReadableError") {
        setCameraErr("Camera access was blocked here. Opening the photo picker instead — you can still choose Camera from it on your phone.");
      }
      openPicker(true);
    }
  }

  function stopCamera() {
    if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
    setCameraStream(null);
    setCameraOpen(false);
  }

  function capturePhoto() {
    const v = videoRef.current, c = canvasRef.current;
    if (!v || !c) return;
    const w = v.videoWidth || 1080, h = v.videoHeight || 1440;
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(v, 0, 0, w, h);
    c.toBlob((blob) => {
      stopCamera();
      if (blob) {
        const file = new File([blob], "coffee-label.jpg", { type: "image/jpeg" });
        scanLabel(file);
      }
    }, "image/jpeg", 0.9);
  }

  // Click a persistent, root-level file input (rendered outside the glass cards).
  function openPicker(useCamera) {
    const ref = useCamera ? cameraInputRef.current : fileInputRef.current;
    if (ref) ref.click();
  }

  function onPicked(e) {
    const f = e.target.files && e.target.files[0];
    if (f) scanLabel(f);
    e.target.value = "";
  }

  function readFileAsDataURL(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(new Error("Could not read the image"));
      r.readAsDataURL(file);
    });
  }

  function mapToOption(value, options) {
    if (!value) return null;
    const v = String(value).toLowerCase();
    let hit = options.find((o) => o.toLowerCase() === v);
    if (hit) return hit;
    hit = options.find((o) => v.includes(o.toLowerCase()) || o.toLowerCase().includes(v));
    return hit || null;
  }

  // Parse a pasted/typed label description into inputs — no camera/file needed.
  // Tries the vision-style mapping locally; if the AI API is reachable it will
  // refine, but this works fully offline as a guaranteed mobile path.
  function parseLabelText(text) {
    const lower = " " + text.toLowerCase() + " ";

    // roast
    let roast = null;
    if (/medium[\s-]*light/.test(lower)) roast = "Medium-Light";
    else if (/medium[\s-]*dark/.test(lower)) roast = "Medium-Dark";
    else if (/\blight\b/.test(lower)) roast = "Light";
    else if (/\bdark\b/.test(lower)) roast = "Dark";
    else if (/\bmedium\b/.test(lower)) roast = "Medium";

    // origin — check known list, then a few common producers
    const countries = [
      "Ethiopia", "Colombia", "Kenya", "Indonesia", "Guatemala", "Brazil",
      "Rwanda", "Costa Rica", "Panama", "Honduras", "Peru", "Yemen",
      "Burundi", "El Salvador", "Mexico", "Tanzania", "Bolivia",
    ];
    let origin = null;
    for (const c of countries) {
      if (lower.includes(c.toLowerCase())) { origin = c; break; }
    }

    // flavor notes — map descriptor words to our flavor tags
    const map = [
      [["berry", "blueberry", "strawberry", "fruit", "peach", "apricot", "stone fruit", "tropical", "mango"], "Fruity"],
      [["floral", "jasmine", "rose", "bergamot", "lavender", "tea"], "Floral"],
      [["chocolate", "cocoa", "cacao", "fudge", "mocha"], "Chocolatey"],
      [["nut", "almond", "hazelnut", "peanut", "walnut", "pecan"], "Nutty"],
      [["earthy", "tobacco", "woody", "leather", "herbal", "savory"], "Earthy"],
      [["citrus", "lemon", "lime", "orange", "grapefruit"], "Citrus"],
      [["caramel", "toffee", "honey", "brown sugar", "molasses", "maple", "butterscotch"], "Caramel"],
      [["spice", "spicy", "cinnamon", "clove", "cardamom", "pepper"], "Spicy"],
    ];
    const flavors = [];
    for (const [words, tag] of map) {
      if (words.some((w) => lower.includes(w))) flavors.push(tag);
    }

    return {
      roast: roast || "Medium",
      origin: origin || (text.trim() ? null : "Ethiopia"),
      flavors: flavors.length ? flavors.slice(0, 4) : ["Chocolatey"],
    };
  }

  function scanFromText(text) {
    if (!text || !text.trim()) return;
    const parsed = parseLabelText(text);
    const nextRoast = parsed.roast;
    const nextOrigin = parsed.origin || origin;
    const nextFlavors = parsed.flavors;
    setRoast(nextRoast);
    if (parsed.origin) { ensureOrigin(parsed.origin); setOrigin(parsed.origin); }
    setFlavors(nextFlavors);
    setScanExtra({ origin: nextOrigin, process: null, variety: null, notes: nextFlavors, confidence: null });
    flash("Label parsed — recipe generated");
    generateFrom({
      roast: nextRoast, origin: nextOrigin, flavors: nextFlavors,
      temp, waterType, ph, grinder, grind, ratio, water, dripper, filter,
    });
  }

  async function scanLabel(file) {
    if (!file) return;
    setScanError(null);

    // Require a personal API key (stored locally on this device).
    const key = (apiKey || "").trim();
    if (!key) {
      setShowApiKey(true);
      setScanError("Add your Anthropic API key below to use photo label reading. It's stored only on this device.");
      return;
    }

    setScanning(true);
    setScanPreview(null);
    try {
      const dataUrl = await readFileAsDataURL(file);
      setScanPreview(dataUrl);
      const base64 = String(dataUrl).split(",")[1];
      const mediaType = file.type || "image/jpeg";

      const sys =
        "You are a third-wave coffee expert reading a bag/label photo. " +
        "Extract brewing-relevant attributes and respond with ONLY a JSON object, no prose, no markdown. " +
        "Schema: {\"roast\":string,\"origin\":string,\"process\":string,\"variety\":string," +
        "\"flavorNotes\":string[],\"readable\":boolean,\"confidence\":number}. " +
        `roast must be one of: ${ROASTS.join(", ")}. ` +
        `origin should be a single country; prefer one of: ${ORIGINS.join(", ")} but any country name is fine. ` +
        `flavorNotes: up to 4 short descriptors, each ideally one of: ${FLAVORS.join(", ")} (map similar words, e.g. berry->Fruity, jasmine->Floral, cocoa->Chocolatey, almond->Nutty, tobacco->Earthy, lemon->Citrus, toffee->Caramel, clove->Spicy). ` +
        "If the image is not a coffee label or is unreadable, set readable=false. confidence 0-1.";

      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          // allow the request to be made directly from a browser
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: sys,
          messages: [
            {
              role: "user",
              content: [
                { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
                { type: "text", text: "Read this coffee label and return the JSON." },
              ],
            },
          ],
        }),
      });

      if (resp.status === 401 || resp.status === 403) {
        throw new Error("That API key was rejected. Double-check it in the key section below.");
      }
      if (!resp.ok) throw new Error(`Vision request failed (${resp.status})`);
      const data = await resp.json();
      const textOut = (data.content || [])
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .replace(/```json|```/g, "")
        .trim();

      let parsed;
      try {
        parsed = JSON.parse(textOut);
      } catch {
        const m = textOut.match(/\{[\s\S]*\}/);
        if (!m) throw new Error("Couldn't parse the label");
        parsed = JSON.parse(m[0]);
      }

      if (parsed.readable === false) {
        throw new Error("That doesn't look like a readable coffee label. Try a clearer, well-lit photo or add details manually.");
      }

      // Map model output to the app's known options
      const nextRoast = mapToOption(parsed.roast, ROASTS) || "Medium";
      const nextOrigin = mapToOption(parsed.origin, ORIGINS) || (parsed.origin ? titleCase(parsed.origin) : "Ethiopia");
      const noteList = Array.isArray(parsed.flavorNotes) ? parsed.flavorNotes : [];
      let nextFlavors = noteList
        .map((n) => mapToOption(n, FLAVORS))
        .filter(Boolean);
      nextFlavors = Array.from(new Set(nextFlavors)).slice(0, 4);
      if (nextFlavors.length === 0) nextFlavors = ["Chocolatey"];

      // If origin isn't in our quick tags, add it so the chip shows up
      setScanExtra({
        origin: nextOrigin,
        process: parsed.process || null,
        variety: parsed.variety || null,
        notes: noteList,
        confidence: typeof parsed.confidence === "number" ? parsed.confidence : null,
      });

      setRoast(nextRoast);
      ensureOrigin(nextOrigin);
      setOrigin(nextOrigin);
      setFlavors(nextFlavors);

      setScanning(false);
      flash("Label read — recipe generated");

      // Generate immediately from the scanned profile
      const state = {
        roast: nextRoast, origin: nextOrigin, flavors: nextFlavors,
        temp, waterType, ph, grinder, grind, ratio, water, dripper, filter,
      };
      generateFrom(state);
    } catch (e) {
      setScanning(false);
      const msg = /Failed to fetch|NetworkError|load failed/i.test(e.message || "")
        ? "Couldn't reach the label reader from here. This needs to run where CuppiCat's AI is available — you can still add the details manually below."
        : (e.message || "Something went wrong reading the label");
      setScanError(msg);
    }
  }

  function optimize() {
    if (!recipe) return;
    const changes = [];
    let nTemp = recipe.temp;
    let nGrind = recipe.grind;
    let nRatio = recipe.ratio;
    const g = recipe.grinder;

    if (feedback.extraction === "bitter") {
      nTemp = round(recipe.temp - 2, 0);
      nGrind = round(Math.min(g.max, recipe.grind + g.step * 2), 1);
      changes.push(["Water temp", `${recipe.temp}°C`, `${nTemp}°C`, "Lower temp slows extraction"]);
      changes.push(["Grind", `${recipe.grind} ${g.unit}`, `${nGrind} ${g.unit}`, "Coarser reduces surface area"]);
    } else if (feedback.extraction === "sour") {
      nTemp = round(recipe.temp + 2, 0);
      nGrind = round(Math.max(g.min, recipe.grind - g.step * 2), 1);
      changes.push(["Water temp", `${recipe.temp}°C`, `${nTemp}°C`, "Higher temp boosts extraction"]);
      changes.push(["Grind", `${recipe.grind} ${g.unit}`, `${nGrind} ${g.unit}`, "Finer increases surface area"]);
    }

    if (feedback.body === "heavy") {
      nRatio = round(recipe.ratio + 0.5, 1);
      changes.push(["Ratio", `1:${recipe.ratio}`, `1:${nRatio}`, "More water thins the body"]);
    } else if (feedback.body === "thin") {
      nRatio = round(recipe.ratio - 0.5, 1);
      changes.push(["Ratio", `1:${recipe.ratio}`, `1:${nRatio}`, "Less water builds body"]);
    }

    const state = { roast, origin, flavors, temp: nTemp, waterType, ph, grinder, grind: nGrind, ratio: nRatio, dose: round(water / nRatio, 1), water, dripper, filter };
    const newRec = buildRecipe(state, { temp: nTemp, grind: nGrind, ratio: nRatio });
    setV2({ recipe: newRec, changes, inputs: captureInputs(state) });
    setTimeout(() => {
      document.getElementById("bp-v2")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  const tempDisplay = useCelsius ? temp : cToF(temp);
  const tempMin = useCelsius ? 88 : 190;
  const tempMax = useCelsius ? 96 : 205;

  const canOptimize = feedback.extraction || feedback.body;

  // Theme palettes. "mix" = dark canvas with light cards for a Nothing-style duotone.
  // glass = translucent card fill; irid1/2/3 = iridescent sheen stops; dot = pixel-texture color.
  const themes = {
    light: {
      bg: "#FBFBFC", pageInk: "#000000", ink: "#0A0A0A", muted: "#6E6E76", faint: "#A8A8B0",
      surface: "rgba(248,248,250,0.66)", card: "#FFFFFF", border: "rgba(0,0,0,0.08)", track: "#E5E5E5",
      red: "#FF0000", thumb: "#FFFFFF", thumbBorder: "#000000",
      glass: "rgba(255,255,255,0.55)", glassBorder: "rgba(255,255,255,0.7)",
      irid1: "rgba(120,180,255,0.20)", irid2: "rgba(255,140,200,0.16)", irid3: "rgba(150,255,210,0.16)",
      dot: "rgba(0,0,0,0.05)", glow: "rgba(120,160,255,0.10)",
      sheenBlend: "normal", sheenOpacity: "0.9",
      pearl1: "#EAF1FB", pearl2: "#DCE7F6", pearl3: "#CFE0F2", pearlGlow: "rgba(160,200,250,0.5)",
    },
    dark: {
      bg: "#070708", pageInk: "#FFFFFF", ink: "#FFFFFF", muted: "#9A9AA2", faint: "#5E5E66",
      surface: "rgba(255,255,255,0.05)", card: "#101012", border: "rgba(255,255,255,0.10)", track: "#2A2A2A",
      red: "#FF2A2A", thumb: "#0A0A0A", thumbBorder: "#FFFFFF",
      glass: "rgba(22,22,26,0.55)", glassBorder: "rgba(255,255,255,0.12)",
      irid1: "rgba(120,180,255,0.18)", irid2: "rgba(255,120,200,0.16)", irid3: "rgba(120,255,210,0.14)",
      dot: "rgba(255,255,255,0.05)", glow: "rgba(120,140,255,0.12)",
      sheenBlend: "screen", sheenOpacity: "0.8",
      pearl1: "#16181F", pearl2: "#0E1016", pearl3: "#08090D", pearlGlow: "rgba(80,110,170,0.35)",
    },
    mix: {
      bg: "#070708", pageInk: "#FFFFFF", ink: "#0A0A0A", muted: "#6E6E76", faint: "#9A9AA0",
      surface: "rgba(248,248,250,0.7)", card: "#FFFFFF", border: "rgba(0,0,0,0.08)", track: "#3A3A3A",
      red: "#FF0000", thumb: "#FFFFFF", thumbBorder: "#000000",
      glass: "rgba(255,255,255,0.62)", glassBorder: "rgba(255,255,255,0.75)",
      irid1: "rgba(120,180,255,0.22)", irid2: "rgba(255,140,200,0.18)", irid3: "rgba(150,255,210,0.18)",
      dot: "rgba(255,255,255,0.06)", glow: "rgba(140,160,255,0.16)",
      sheenBlend: "normal", sheenOpacity: "0.95",
      pearl1: "#1A1D26", pearl2: "#10121A", pearl3: "#0A0B10", pearlGlow: "rgba(120,150,210,0.4)",
    },
  };
  const t = themes[theme];

  const themeVars = {
    "--bg": t.bg, "--page-ink": t.pageInk, "--ink": t.ink, "--muted": t.muted, "--faint": t.faint,
    "--surface": t.surface, "--card": t.card, "--border": t.border,
    "--track": t.track, "--red": t.red, "--thumb": t.thumb, "--thumb-border": t.thumbBorder,
    "--glass": t.glass, "--glass-border": t.glassBorder,
    "--irid1": t.irid1, "--irid2": t.irid2, "--irid3": t.irid3,
    "--dot": t.dot, "--glow": t.glow,
    "--pearl1": t.pearl1, "--pearl2": t.pearl2, "--pearl3": t.pearl3, "--pearlGlow": t.pearlGlow,
    "--sheen-blend": t.sheenBlend, "--sheen-opacity": t.sheenOpacity,
    fontFamily: "Inter, Helvetica, Arial, sans-serif",
  };

  return (
    <div className="min-h-screen bp-root" style={{ ...themeVars, background: "transparent", color: "var(--page-ink)" }}>
      <style>{`
        .bp-root { color: var(--page-ink); position: relative; isolation: isolate; }

        /* ---- Parallax pixel-texture background ---- */
        .bp-bg { position: fixed; inset: 0; z-index: -2; pointer-events: none; overflow: hidden; background: var(--bg); }
        .bp-bg-layer { position: absolute; inset: -25%; will-change: transform; }
        /* glossy pearl base */
        .bp-bg-pearl {
          position:absolute; inset:0;
          background:
            radial-gradient(120% 90% at 50% -10%, #ffffff 0%, var(--pearl1) 38%, var(--pearl2) 70%, var(--pearl3) 100%);
        }
        /* soft moving sheen highlight that drifts on scroll */
        .bp-bg-pearl-sheen {
          background:
            radial-gradient(50% 40% at 30% 22%, rgba(255,255,255,0.55), transparent 60%),
            radial-gradient(45% 38% at 78% 30%, var(--pearlGlow), transparent 62%),
            radial-gradient(60% 50% at 50% 92%, rgba(255,255,255,0.30), transparent 60%);
          filter: blur(28px) hue-rotate(var(--scrollHue, 0deg));
          opacity: 0.8;
          transition: filter 0.2s linear;
        }

        /* ---- Frosted iridescent glass cards ---- */
        .bp-card {
          position: relative;
          background: var(--glass);
          border: 1px solid var(--glass-border);
          color: var(--ink);
          -webkit-backdrop-filter: blur(18px) saturate(160%);
          backdrop-filter: blur(18px) saturate(160%);
          box-shadow: 0 1px 0 0 rgba(255,255,255,0.25) inset,
                      0 8px 30px -12px rgba(0,0,0,0.25);
          overflow: hidden;
        }
        /* iridescent sheen sweep + top highlight */
        .bp-card::before {
          content: "";
          position: absolute; inset: 0;
          background:
            linear-gradient(135deg, var(--irid1) 0%, transparent 30%, transparent 70%, var(--irid2) 100%),
            radial-gradient(120% 80% at 0% 0%, var(--irid3), transparent 45%);
          opacity: var(--sheen-opacity);
          pointer-events: none;
          mix-blend-mode: var(--sheen-blend);
        }
        .bp-card > * { position: relative; z-index: 1; }

        .bp-surface { background: var(--surface); }
        .bp-border { border-color: var(--border); }
        .bp-muted { color: var(--muted); }
        .bp-faint { color: var(--faint); }
        .bp-chip-on { background: var(--ink); color: var(--card); border-color: var(--ink); }
        .bp-chip-off { background: var(--surface); color: var(--muted); border-color: var(--border); }
        .bp-chip-off:hover { border-color: var(--faint); }
        /* ---- Iridescent frosted-glass sliders ---- */
        .bp-slider-wrap { position:relative; border-radius:9999px; padding:0; }
        .bp-slider-wrap::before {
          content:""; position:absolute; inset:-4px -2px; border-radius:9999px;
          background:linear-gradient(115deg, rgba(160,107,255,0), rgba(79,195,247,0), rgba(52,224,192,0), rgba(255,111,181,0));
          background-size:300% 300%;
          -webkit-backdrop-filter:blur(6px) saturate(160%); backdrop-filter:blur(6px) saturate(160%);
          opacity:0; transition:opacity .25s ease; pointer-events:none; z-index:0;
        }
        @media (hover:hover){
          .bp-slider-wrap:hover::before{
            opacity:1;
            background:linear-gradient(115deg, rgba(160,107,255,0.45), rgba(79,195,247,0.4), rgba(52,224,192,0.4), rgba(255,111,181,0.45));
            background-size:300% 300%; animation:bpIridShift 3s ease infinite;
          }
        }
        .bp-slider-wrap:active::before, .bp-slider-wrap:focus-within::before{
          opacity:1;
          background:linear-gradient(115deg, rgba(160,107,255,0.6), rgba(79,195,247,0.55), rgba(52,224,192,0.55), rgba(255,111,181,0.6));
          background-size:300% 300%; animation:bpIridShift 1.6s ease infinite;
        }
        .bp-slider { position:relative; z-index:1; }
        .bp-slider::-webkit-slider-thumb{ -webkit-appearance:none; appearance:none; width:20px; height:20px; border-radius:50%; background:radial-gradient(circle at 35% 30%, #ffffff, #e9e9ff 40%, #b9b0ff 75%, #8f7bff); border:2px solid rgba(255,255,255,0.85); box-shadow:0 2px 8px -1px rgba(120,90,255,0.55), inset 0 1px 2px rgba(255,255,255,0.9); cursor:pointer; transition:box-shadow .2s ease, transform .12s ease; -webkit-backdrop-filter:blur(4px); backdrop-filter:blur(4px); }
        .bp-slider::-moz-range-thumb{ width:20px; height:20px; border-radius:50%; background:radial-gradient(circle at 35% 30%, #ffffff, #e9e9ff 40%, #b9b0ff 75%, #8f7bff); border:2px solid rgba(255,255,255,0.85); box-shadow:0 2px 8px -1px rgba(120,90,255,0.55); cursor:pointer; }
        .bp-slider-wrap:hover .bp-slider::-webkit-slider-thumb,
        .bp-slider-wrap:active .bp-slider::-webkit-slider-thumb{ box-shadow:0 0 0 5px rgba(120,150,255,0.18), 0 4px 14px -2px rgba(120,90,255,0.7); transform:scale(1.08); }
        .bp-slider:focus-visible{ outline:2px solid var(--red); outline-offset:4px; }
        /* glass iridescent option buttons */
        .bp-opt { position: relative; overflow: hidden; -webkit-backdrop-filter: blur(8px) saturate(150%); backdrop-filter: blur(8px) saturate(150%); }
        .bp-opt::after { content:""; position:absolute; inset:0; background:linear-gradient(135deg, rgba(255,255,255,0.5) 0%, transparent 35%, transparent 65%, rgba(255,255,255,0.18) 100%); pointer-events:none; opacity:0.7; }
        .bp-opt[data-active="1"] { transform: translateY(-1px); }
        .bp-opt:active { transform: scale(0.96); }
        select.bp-select { background: var(--surface); color: var(--ink); border:1px solid var(--border); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
        select.bp-select:focus { outline:none; border-color: var(--ink); }
        input.bp-input { color: var(--ink); }
        input.bp-input::placeholder { color: var(--faint); }
        .bp-cta { background: var(--ink); color: var(--card); position: relative; overflow: hidden; }
        .bp-cta-red { background: var(--red); color:#fff; position: relative; overflow: hidden; }
        .bp-card-accent { border-color: var(--ink) !important; }
        .bp-dot-node { border-color: var(--ink); background: var(--card); }
        .bp-warn { background: color-mix(in srgb, var(--red) 9%, var(--card)); border:1px solid color-mix(in srgb, var(--red) 28%, var(--card)); }
        .bp-warn-text { color: color-mix(in srgb, var(--red) 70%, var(--ink)); }

        /* ---- Global iridescent frosted-glass button hover/active ---- */
        @keyframes bpIridShift { 0%{ background-position:0% 50%; } 50%{ background-position:100% 50%; } 100%{ background-position:0% 50%; } }
        button:not(:disabled), label[class*="cursor-pointer"], a.group {
          position: relative;
        }
        /* the shimmer overlay element */
        button:not(:disabled)::before {
          content:"";
          position:absolute; inset:0; border-radius:inherit;
          background:linear-gradient(115deg, rgba(160,107,255,0.0), rgba(79,195,247,0.0), rgba(52,224,192,0.0), rgba(255,111,181,0.0));
          background-size:300% 300%;
          opacity:0; transition:opacity .25s ease;
          pointer-events:none; z-index:0;
          -webkit-backdrop-filter: blur(6px) saturate(160%); backdrop-filter: blur(6px) saturate(160%);
          mix-blend-mode: screen;
        }
        @media (hover:hover) {
          button:not(:disabled):hover::before {
            opacity:1;
            background:linear-gradient(115deg, rgba(160,107,255,0.55), rgba(79,195,247,0.5), rgba(52,224,192,0.5), rgba(255,111,181,0.55));
            background-size:300% 300%;
            animation:bpIridShift 3s ease infinite;
          }
          button:not(:disabled):hover { box-shadow:0 6px 22px -8px rgba(120,120,255,0.5); transform:translateY(-1px); }
        }
        button:not(:disabled):active::before {
          opacity:1;
          background:linear-gradient(115deg, rgba(160,107,255,0.7), rgba(79,195,247,0.65), rgba(52,224,192,0.65), rgba(255,111,181,0.7));
          background-size:300% 300%;
          animation:bpIridShift 1.5s ease infinite;
        }
        button:not(:disabled):active { transform:scale(0.97); }
        /* keep button text/icons above the shimmer */
        button > * { position:relative; z-index:1; }

        /* ---- Nothing-style pixel loader ---- */
        @keyframes bpPixel { 0%,100%{ opacity:.12; } 40%{ opacity:1; } }
        @keyframes bpDrip { 0%{ transform:translateY(-2px); opacity:0; } 30%{ opacity:1; } 100%{ transform:translateY(14px); opacity:0; } }
        /* pour diagram animations — one gentle pulse for all */
        @keyframes bpSoft { 0%,100%{ opacity:0.65; transform:scale(0.97); } 50%{ opacity:1; transform:scale(1.03); } }
        .bp-anim-soft { animation:bpSoft 1.8s ease-in-out infinite; }
        /* logo: head glances left/right, ears flop */
        @keyframes catGlance { 0%,20%{ transform:translateX(0) rotate(0); } 35%{ transform:translateX(-1.1px) rotate(-3deg); } 55%{ transform:translateX(0) rotate(0); } 70%{ transform:translateX(1.1px) rotate(3deg); } 85%,100%{ transform:translateX(0) rotate(0); } }
        @keyframes catEarL { 0%,100%{ transform:rotate(0); } 35%{ transform:rotate(-16deg); } 60%{ transform:rotate(4deg); } }
        @keyframes catEarR { 0%,100%{ transform:rotate(0); } 35%{ transform:rotate(14deg); } 60%{ transform:rotate(-5deg); } }
        .cat-head { transform-origin:9px 10px; animation:catGlance 5s ease-in-out infinite; }
        .cat-ear-l { animation:catEarL 5s ease-in-out infinite; }
        .cat-ear-r { animation:catEarR 5s ease-in-out infinite; }
        /* boiling water surface */
        /* pour directional line that flows (fades behind the head) */
        @keyframes bpPourDash { to { stroke-dashoffset: -74; } }
        .bp-pour-dash { animation: bpPourDash 1.3s linear infinite; }
        .bp-grid { display:grid; grid-template-columns:repeat(5,10px); grid-auto-rows:10px; gap:5px; }
        .bp-dot { width:10px; height:10px; border-radius:2px; background:var(--ink); animation:bpPixel 1.1s steps(1,end) infinite; }
        .bp-dot.red { background:var(--red); }
        .bp-drip { width:6px; height:6px; border-radius:50%; background:var(--red); animation:bpDrip 1s ease-in infinite; }
        @media (prefers-reduced-motion: reduce){
          .bp-dot, .bp-drip { animation-duration: 2.4s; }
          .bp-bg-layer { transition: none !important; }
        }
      `}</style>

      {/* Glossy pearl background */}
      <div className="bp-bg" aria-hidden="true">
        <div className="bp-bg-pearl" />
        <div ref={bgGlowRef} className="bp-bg-layer bp-bg-pearl-sheen" />
      </div>


      {/* Persistent file inputs — kept at root, outside any glass card, so the
          native picker isn't affected by card stacking/overflow. */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onPicked}
        style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", border: 0 }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={onPicked}
        style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", border: 0 }}
      />

      {/* In-app camera capture (uses getUserMedia → native permission prompt) */}
      {cameraOpen && (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white">
              Frame the coffee label
            </span>
            <button onClick={stopCamera} aria-label="Close camera" className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center">
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 relative overflow-hidden">
            <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" />
            {/* scan frame guide */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-[78%] h-[58%] rounded-2xl" style={{ border: "2px solid rgba(255,255,255,0.85)", boxShadow: "0 0 0 9999px rgba(0,0,0,0.35)" }} />
            </div>
          </div>
          <div className="px-4 py-5 flex items-center justify-center gap-6 bg-black">
            <button onClick={stopCamera} className="text-sm text-white/70 font-medium">Cancel</button>
            <button onClick={capturePhoto} aria-label="Capture" className="w-16 h-16 rounded-full bg-white flex items-center justify-center active:scale-95 transition-transform">
              <span className="w-12 h-12 rounded-full" style={{ border: "3px solid #000" }} />
            </button>
            <span className="text-sm text-transparent select-none">Cancel</span>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}

      {/* Real-life pouring guide with timer */}
      {guideRecipe && (
        <PourGuide
          recipe={guideRecipe}
          onClose={() => setGuideRecipe(null)}
          onDone={() => {
            setGuideRecipe(null);
            haptic("success");
            flash("Brew complete — how was it?");
            setTimeout(() => document.getElementById("bp-result")?.scrollIntoView({ behavior: "smooth", block: "end" }), 80);
          }}
        />
      )}

      <div className="max-w-3xl mx-auto px-4 py-10 sm:px-6">

        {/* Header */}
        <header className="mb-10 flex flex-col items-center text-center">
          <h1 className="flex items-center gap-3 m-0">
            <CuppiCatLogo size={42} />
            <PixelText text="CuppiCat" scale={5} color="var(--page-ink)" />
            <span className="sr-only">CuppiCat</span>
          </h1>

          {/* Theme toggle — centered */}
          <div className="flex items-center gap-1 rounded-full p-1 bp-surface mt-4" style={{ border: "1px solid var(--border)" }}>
            {[
              { id: "light", icon: Sun, label: "Light" },
              { id: "dark", icon: Moon, label: "Dark" },
              { id: "mix", icon: Contrast, label: "Mix" },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => { haptic("tick"); setTheme(id); }}
                title={label}
                className={`px-3 h-7 rounded-full flex items-center gap-1.5 transition-colors ${theme === id ? "bp-chip-on" : "bp-muted"}`}
              >
                <Icon size={13} strokeWidth={2.25} />
                <span className="text-[10px] font-semibold uppercase tracking-wide">{label}</span>
              </button>
            ))}
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] bp-faint mb-1 mt-5">
            Coffee Brew Lab
          </p>
          <p className="mt-2 text-sm bp-muted max-w-md leading-relaxed">
            The intelligent coffee ratio calculator. Tune your beans, water, and grind — get a
            precise, physics-aware recipe you can dial in shot after shot.
          </p>
        </header>

        {/* ---------------- Scan coffee label ---------------- */}
        <ScanCard
          scanning={scanning}
          scanError={scanError}
          scanPreview={scanPreview}
          scanExtra={scanExtra}
          manualMode={manualMode}
          onManual={() => { setManualMode(true); setScanError(null); setTimeout(() => document.getElementById("bp-inputs")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}
          onCamera={() => requestCamera()}
          onUpload={() => openPicker(false)}
          onScanText={(txt) => scanFromText(txt)}
          onFile={(f) => { if (f) scanLabel(f); }}
          onRetry={() => { setScanError(null); setScanPreview(null); }}
          onPasteHint={true}
          scanDebug={scanDebug}
          cameraErr={cameraErr}
          apiKey={apiKey}
          setApiKey={setApiKey}
          showApiKey={showApiKey}
          setShowApiKey={setShowApiKey}
        />

        {/* ---------------- Library + Inbox ---------------- */}
        <div className="space-y-3 mb-6">
          <Collapsible
            open={showLibrary}
            onToggle={() => setShowLibrary((o) => !o)}
            icon={Library}
            title="My Recipes"
            count={saved.length}
          >
            {saved.length === 0 ? (
              <EmptyRow text="No saved recipes yet. Generate a brew print, then tap Save." />
            ) : (
              <div className="space-y-2">
                {saved.map((r) => (
                  <RecipeRow
                    key={r.id}
                    record={r}
                    onView={() => { viewRecipe(r.inputs); }}
                    onEdit={() => { loadInputs(r.inputs); setEditingId(r.id); window.scrollTo({ top: 0, behavior: "smooth" }); flash(`Editing "${r.name}" — change inputs, then Update`); }}
                    onShare={() => nativeShare(r)}
                    onDelete={() => deleteSaved(r.id)}
                    editing={editingId === r.id}
                  />
                ))}
              </div>
            )}
          </Collapsible>

          <Collapsible
            open={showInbox}
            onToggle={() => setShowInbox((o) => !o)}
            icon={Inbox}
            title="Shared With Me"
            count={inbox.length}
            accentCount
          >
            {inbox.length === 0 ? (
              <EmptyRow text="Recipes friends share with you land here. Open a CuppiCat link to receive one." />
            ) : (
              <div className="space-y-2">
                {inbox.map((r) => (
                  <RecipeRow
                    key={r.id}
                    record={r}
                    fromFriend
                    onView={() => { viewRecipe(r.inputs); flash(`Viewing ${r.by}'s "${r.name}"`); }}
                    onKeep={() => keepFromInbox(r)}
                    onShare={() => nativeShare(r)}
                    onDelete={() => deleteInbox(r.id)}
                  />
                ))}
              </div>
            )}
          </Collapsible>
        </div>

        {/* ---------------- Inputs ---------------- */}
        <div id="bp-inputs" className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          {/* Bean profile */}
          <Card className="sm:col-span-2">
            <DotLabel icon={Coffee}>Bean Profile</DotLabel>

            <div className="space-y-5">
              <div>
                <p className="text-xs bp-muted mb-2">Roast level</p>
                <Segmented options={ROASTS} value={roast} onChange={setRoast} colorMap={ROAST_COLORS} />
              </div>

              <div>
                <p className="text-xs bp-muted mb-2">Origin</p>
                <Segmented options={originList} value={origin} onChange={setOrigin} colorMap={ORIGIN_COLORS} />
                <input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="…or type an origin"
                  className="bp-input mt-2 w-full bp-surface border bp-border rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-[color:var(--ink)]"
                />
              </div>

              <div>
                <p className="text-xs bp-muted mb-2">Flavor notes</p>
                <div className="flex flex-wrap gap-1.5">
                  {FLAVORS.map((f) => (
                    <Tag key={f} label={f} active={flavors.includes(f)} onClick={() => toggleFlavor(f)} hue={FLAVOR_COLORS[f] || FLAVOR_COLORS.default} />
                  ))}
                  {/* custom niche notes the user added */}
                  {flavors.filter((f) => !FLAVORS.includes(f)).map((f) => (
                    <Tag key={f} label={f} active onClick={() => toggleFlavor(f)} hue="#9A7BE0" />
                  ))}
                </div>
                <div className="flex gap-2 mt-2">
                  <input
                    value={nicheFlavor}
                    onChange={(e) => setNicheFlavor(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { addNiche(); } }}
                    placeholder="Add a niche note (e.g. lychee, sake, jasmine)"
                    className="bp-input flex-1 bp-surface border bp-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[color:var(--ink)]"
                  />
                  <button
                    type="button"
                    onClick={addNiche}
                    disabled={!nicheFlavor.trim()}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold ${nicheFlavor.trim() ? "bp-cta" : "bp-surface bp-faint cursor-not-allowed"}`}
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </Card>

          {/* Water */}
          <Card>
            <DotLabel icon={Droplet}>Water Profile</DotLabel>

            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs bp-muted">Temperature</p>
                  <button
                    onClick={() => setUseCelsius((c) => !c)}
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full bp-surface border bp-border hover:border-[color:var(--faint)]"
                  >
                    {useCelsius ? "°C" : "°F"}
                  </button>
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl font-bold tabular-nums">{tempDisplay}</span>
                  <span className="text-sm bp-faint">{useCelsius ? "°C" : "°F"}</span>
                </div>
                <Slider
                  min={tempMin} max={tempMax} step={1}
                  value={tempDisplay}
                  onChange={(v) => setTemp(useCelsius ? v : round(((v - 32) * 5) / 9, 0))}
                />
                <div className="flex justify-between mt-1 text-[10px] bp-faint tabular-nums">
                  <span>{tempMin}{useCelsius ? "°C" : "°F"}</span>
                  <span>{tempMax}{useCelsius ? "°C" : "°F"}</span>
                </div>
              </div>

              <div>
                <p className="text-xs bp-muted mb-2">Water type</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {WATER_TYPES.map((w) => {
                    const active = waterType === w.id;
                    return (
                      <button
                        key={w.id}
                        onClick={() => { setWaterType(w.id); setPh(w.ph); }}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl border text-left transition-colors
                          ${active ? "bp-chip-on" : "bp-surface bp-border hover:border-[color:var(--faint)]"}`}
                      >
                        <span className="text-xs font-medium">{w.label}</span>
                        <span className={`text-[10px] ${active ? "bp-faint" : "bp-faint"}`}>{w.note}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <button
                  onClick={() => setShowPh((s) => !s)}
                  className="flex items-center gap-1.5 text-[11px] font-medium bp-muted hover:text-[color:var(--ink)]"
                >
                  <Beaker size={12} /> Advanced: pH input
                  <ChevronRight size={12} className={`transition-transform ${showPh ? "rotate-90" : ""}`} />
                </button>
                {showPh && (
                  <div className="mt-3">
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-xl font-bold tabular-nums">{round(ph, 1)}</span>
                      <span className="text-xs bp-faint">pH</span>
                    </div>
                    <Slider min={6} max={9} step={0.1} value={ph} onChange={setPh} />
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Grind + equipment */}
          <Card>
            <DotLabel icon={Settings2}>Grind & Equipment</DotLabel>

            <div className="space-y-5">
              <div>
                <p className="text-xs bp-muted mb-2">Grinder</p>
                <div className="relative">
                  <select
                    value={grinder}
                    onChange={(e) => onGrinderChange(e.target.value)}
                    className="w-full appearance-none bp-surface border bp-border rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-[color:var(--ink)]"
                  >
                    {Object.entries(GRINDERS).map(([k, g]) => (
                      <option key={k} value={k}>{g.label}</option>
                    ))}
                  </select>
                  <ChevronRight size={16} className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 bp-faint pointer-events-none" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs bp-muted">Setting (turn the dial)</p>
                  <span className="text-xs font-semibold tabular-nums">
                    {grind} {grinderObj.unit}
                  </span>
                </div>
                <GrindDial
                  min={grinderObj.min} max={grinderObj.max} step={grinderObj.step}
                  value={grind} unit={grinderObj.unit}
                  onChange={setGrind}
                />
                <div className="flex justify-between mt-1 text-[10px] bp-faint tabular-nums">
                  <span>{grinderObj.min} · fine</span>
                  <span>coarse · {grinderObj.max}</span>
                </div>
              </div>

              {/* contextual coarseness */}
              <div className="bp-surface rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">{coarse.label}</span>
                  <span className="text-[11px] bp-muted tabular-nums">{coarse.micron}</span>
                </div>
                <div className="flex gap-1">
                  {COARSE_LABELS.map((_, i) => (
                    <div
                      key={i}
                      className="h-1.5 flex-1 rounded-full"
                      style={{ background: i <= coarse.idx ? "var(--ink)" : "var(--track)" }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Brewer + filter */}
          <Card>
            <DotLabel icon={FlaskConical}>Brewer & Filter</DotLabel>

            <div className="space-y-5">
              <div>
                <p className="text-xs bp-muted mb-2">Dripper / brewer</p>
                <div className="relative">
                  <select
                    value={dripper}
                    onChange={(e) => setDripper(e.target.value)}
                    className="w-full appearance-none bp-select rounded-xl px-3 py-2.5 text-sm font-medium"
                  >
                    {Object.entries(DRIPPERS).map(([k, d]) => (
                      <option key={k} value={k}>{d.label}</option>
                    ))}
                  </select>
                  <ChevronRight size={16} className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 bp-faint pointer-events-none" />
                </div>
                <p className="text-[11px] bp-faint mt-1.5">{DRIPPERS[dripper].note}</p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <FilterIcon size={12} className="bp-muted" />
                  <p className="text-xs bp-muted">Filter paper (if any)</p>
                </div>
                <div className="relative">
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="w-full appearance-none bp-select rounded-xl px-3 py-2.5 text-sm font-medium"
                  >
                    {Object.entries(FILTERS).map(([k, f]) => (
                      <option key={k} value={k}>{f.label}</option>
                    ))}
                  </select>
                  <ChevronRight size={16} className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 bp-faint pointer-events-none" />
                </div>
                <p className="text-[11px] bp-faint mt-1.5">{FILTERS[filter].note}</p>
              </div>

              {/* flow indicator */}
              <div className="bp-surface rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">Flow rate</span>
                  <span className="text-[11px] bp-muted">
                    {FILTERS[filter].flow > 1 ? "Fast" : FILTERS[filter].flow < -1 ? "Slow" : "Balanced"}
                  </span>
                </div>
                <div className="flex gap-1">
                  {[-2, -1, 0, 1, 2].map((lvl) => {
                    const on = FILTERS[filter].flow === lvl;
                    return (
                      <div
                        key={lvl}
                        className="h-1.5 flex-1 rounded-full"
                        style={{ background: on ? "var(--red)" : "var(--track)" }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>

          {/* Weight & ratio */}
          <Card className="sm:col-span-2">
            <DotLabel icon={Scale}>Weight & Ratio</DotLabel>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs bp-muted mb-2">Brew ratio (1:x)</p>
                <div className="flex items-center gap-2 bp-surface border bp-border rounded-xl px-3 py-2.5">
                  <span className="text-sm bp-faint">1:</span>
                  <input
                    type="number" step="0.1" min="10" max="20"
                    value={ratio}
                    onChange={(e) => syncFrom("ratio", parseFloat(e.target.value) || 0)}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums focus:outline-none"
                  />
                </div>
                <div className="bp-slider-wrap mt-3">
                  <input
                    type="range" min="13" max="19" step="0.1" value={ratio}
                    onChange={(e) => { haptic("tick"); syncFrom("ratio", parseFloat(e.target.value)); }}
                    className="w-full h-1.5 rounded-full appearance-none cursor-pointer bp-slider"
                    style={{ background: `linear-gradient(to right, transparent 0%, transparent ${((ratio-13)/6)*100}%, var(--track) ${((ratio-13)/6)*100}%, var(--track) 100%), linear-gradient(90deg, #7B61FF, #4FC3F7 35%, #34E0C0 ${((ratio-13)/6)*100}%)`, backgroundClip: "padding-box" }}
                  />
                </div>
              </div>

              <div>
                <p className="text-xs bp-muted mb-2">Dry coffee (g)</p>
                <div className="flex items-center gap-2 bp-surface border bp-border rounded-xl px-3 py-2.5">
                  <input
                    type="number" step="0.1" min="5" max="60"
                    value={dose}
                    onChange={(e) => syncFrom("dose", parseFloat(e.target.value) || 0)}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums focus:outline-none"
                  />
                  <span className="text-sm bp-faint">g</span>
                </div>
              </div>

              <div>
                <p className="text-xs bp-muted mb-2">Water (g)</p>
                <div className="flex items-center gap-2 bp-surface border bp-border rounded-xl px-3 py-2.5">
                  <input
                    type="number" step="1" min="50" max="1000"
                    value={water}
                    onChange={(e) => syncFrom("water", parseFloat(e.target.value) || 0)}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums focus:outline-none"
                  />
                  <span className="text-sm bp-faint">g</span>
                </div>
              </div>
            </div>
            <p className="text-[11px] bp-faint mt-3">
              Edit any field — the other two stay in sync. Last edited:{" "}
              <span className="font-medium" style={{color:"var(--ink)"}}>{lastEdited}</span>.
            </p>
          </Card>
        </div>

        {/* Generate */}
        <button
          onClick={() => { haptic("bump"); generate(); }}
          disabled={loading}
          className="group bp-cta w-full mt-5 rounded-2xl py-4 flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          <Sparkles size={16} strokeWidth={2.5} />
          <span className="text-sm font-semibold uppercase tracking-[0.22em]">
            {loading ? "Brewing…" : "Generate Brew Print"}
          </span>
          <ArrowRight size={16} strokeWidth={2.5} className="group-hover:translate-x-1 transition-transform" />
        </button>

        {/* ---------------- Pixel loader ---------------- */}
        {loading && <PixelLoader />}

        {/* ---------------- Result ---------------- */}
        {!loading && recipe && (
          <div id="bp-result" className="mt-8">
            <RecipeView recipe={recipe} title="Brew Print" version="V1" onStartGuide={() => { setGuideRecipe(recipe); }} />

            <SaveShareBar
              editingId={editingId}
              defaultName={defaultRecipeName({ roast, origin, dripper })}
              onSave={saveCurrent}
              onShareCurrent={() => nativeShare({
                name: defaultRecipeName({ roast, origin, dripper }),
                by: "You",
                inputs: captureInputs({ roast, origin, flavors, temp, waterType, ph, grinder, grind, dripper, filter, ratio, dose, water }),
              })}
              onCancelEdit={() => { setEditingId(null); flash("Edit cancelled"); }}
            />

            {/* Star rating */}
            <Card className="mt-4">
              <DotLabel icon={Star}>Rate your cup</DotLabel>
              <p className="text-xs bp-muted mb-4">How much did you enjoy the taste? Your rating helps tune the next brew.</p>
              <StarRating
                value={rating}
                onChange={(n) => {
                  haptic(n >= 4 ? "success" : "bump");
                  setRating(n);
                  if (n > 0 && n <= 3) { setShowFeedback(true); flash("Let's dial it in — tell us what was off"); }
                  else if (n >= 4) { setShowFeedback(false); flash(n === 5 ? "Perfect cup! ☕" : "Nice one!"); }
                }}
              />
              {rating >= 4 && (
                <p className="text-xs bp-muted mt-4 text-center">
                  Glad it landed. You can still open tuning feedback if you want to fine-tune.
                  <button onClick={() => setShowFeedback((s) => !s)} className="ml-1 underline" style={{ color: "var(--ink)" }}>
                    {showFeedback ? "Hide" : "Tune anyway"}
                  </button>
                </p>
              )}
            </Card>

            {/* Feedback — shown for low scores or on request */}
            {showFeedback && (
            <Card className="mt-4">
              <DotLabel icon={Sparkles}>Tasting Feedback</DotLabel>
              <p className="text-xs bp-muted mb-4">
                Brewed it? Tell CuppiCat how it tasted and it will correct the recipe using extraction physics.
              </p>

              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] mb-2">Extraction</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <FeedbackBtn label="Too Bitter / Dry" sub="Over-extracted" active={feedback.extraction === "bitter"} onClick={() => { haptic("tick"); setFeedback((f) => ({ ...f, extraction: "bitter" })); }} />
                    <FeedbackBtn label="Perfect" active={feedback.extraction === "perfect"} onClick={() => { haptic("tick"); setFeedback((f) => ({ ...f, extraction: "perfect" })); }} good />
                    <FeedbackBtn label="Too Sour / Weak" sub="Under-extracted" active={feedback.extraction === "sour"} onClick={() => { haptic("tick"); setFeedback((f) => ({ ...f, extraction: "sour" })); }} />
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] mb-2">Body</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <FeedbackBtn label="Too Heavy / Muddy" active={feedback.body === "heavy"} onClick={() => { haptic("tick"); setFeedback((f) => ({ ...f, body: "heavy" })); }} />
                    <FeedbackBtn label="Just Right" active={feedback.body === "ok"} onClick={() => { haptic("tick"); setFeedback((f) => ({ ...f, body: "ok" })); }} good />
                    <FeedbackBtn label="Too Thin / Watery" active={feedback.body === "thin"} onClick={() => { haptic("tick"); setFeedback((f) => ({ ...f, body: "thin" })); }} />
                  </div>
                </div>
              </div>

              <button
                onClick={() => { haptic("bump"); optimize(); }}
                disabled={!canOptimize}
                className={`w-full mt-5 rounded-xl py-3 flex items-center justify-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] transition-colors
                  ${canOptimize ? "bp-cta-red" : "bp-surface bp-faint cursor-not-allowed"}`}
              >
                <Zap size={15} strokeWidth={2.5} /> Optimize Recipe
              </button>
            </Card>
            )}
          </div>
        )}

        {/* ---------------- V2 ---------------- */}
        {v2 && (
          <div id="bp-v2" className="mt-4">
            <div className="flex items-center gap-2 mb-3 px-1">
              <RotateCcw size={14} className="text-[#FF0000]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FF0000]">
                Optimized — what changed
              </span>
            </div>

            {v2.changes.length === 0 ? (
              <Card>
                <p className="text-sm bp-muted">
                  Your feedback marked the brew as dialed-in. No corrections needed — keep this recipe.
                </p>
              </Card>
            ) : (
              <Card className="mb-4">
                <div className="space-y-2">
                  {v2.changes.map((c, i) => (
                    <div key={i} className="flex items-center gap-3 py-2 border-b bp-border last:border-0">
                      <span className="text-xs font-semibold uppercase tracking-wide w-24 shrink-0">{c[0]}</span>
                      <div className="flex items-center gap-2 text-sm tabular-nums">
                        <span className="bp-faint line-through">{c[1]}</span>
                        <ArrowRight size={13} className="text-[#FF0000]" />
                        <span className="font-bold">{c[2]}</span>
                      </div>
                      <span className="hidden sm:block text-[11px] bp-faint ml-auto">{c[3]}</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <RecipeView recipe={v2.recipe} title="Optimized Brew Print" version="V2" accent onStartGuide={() => { setGuideRecipe(v2.recipe); }} />

            <SaveShareBar
              editingId={editingId}
              defaultName={defaultRecipeName({ roast, origin, dripper }) + " (V2)"}
              saveLabelOverride="Save V2"
              onSave={saveOptimized}
              onShareCurrent={() => nativeShare({
                name: defaultRecipeName({ roast, origin, dripper }) + " (V2)",
                by: "You",
                inputs: v2.inputs,
              })}
              onCancelEdit={() => { setEditingId(null); flash("Edit cancelled"); }}
            />
          </div>
        )}

        <footer className="mt-12 pt-6 border-t bp-border text-center">
          <p className="text-[10px] uppercase tracking-[0.25em] bp-faint">
            CuppiCat · Dial in · Repeat
          </p>
        </footer>
      </div>

      {/* Save decision: update existing vs save as new */}
      {pendingSave && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setPendingSave(null)} />
          <div className="relative bp-card rounded-t-3xl sm:rounded-3xl w-full sm:max-w-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <Bookmark size={16} style={{ color: "var(--ink)" }} />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--ink)" }}>
                Recipe already saved
              </span>
            </div>
            <p className="text-sm bp-muted leading-relaxed mb-1">
              <span className="font-semibold" style={{ color: "var(--ink)" }}>"{pendingSave.existing.name}"</span> already exists in your saved recipes. Would you like to update it, or save this as a new recipe?
            </p>
            <div className="bp-surface rounded-xl p-3 my-4 text-[11px] bp-muted">
              New values: 1:{pendingSave.inputs.ratio} · {pendingSave.inputs.dose}g/{pendingSave.inputs.water}g · {pendingSave.inputs.temp}°C · grind {pendingSave.inputs.grind}
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => doUpdateExisting(pendingSave.existing.id, pendingSave.name, pendingSave.inputs)}
                className="bp-cta rounded-xl py-2.5 flex items-center justify-center gap-1.5 text-sm font-semibold"
              >
                <BookmarkCheck size={15} /> Update "{pendingSave.existing.name}"
              </button>
              <button
                onClick={() => doSaveNew(pendingSave.name, pendingSave.inputs)}
                className="rounded-xl py-2.5 flex items-center justify-center gap-1.5 text-sm font-semibold border bp-border"
                style={{ color: "var(--ink)" }}
              >
                <Bookmark size={15} /> Save as new
              </button>
              <button
                onClick={() => setPendingSave(null)}
                className="text-[11px] bp-muted hover:text-[color:var(--ink)] mt-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share sheet (fallback when no native share, or for explicit channel pick) */}
      {shareTarget && (
        <ShareSheet
          record={shareTarget}
          onClose={() => setShareTarget(null)}
          onCopyLink={() => copyToClipboard(buildShareLink(shareTarget), "Link copied")}
          onCopyText={() => copyToClipboard(shareText(shareTarget) + "\n" + buildShareLink(shareTarget), "Recipe copied")}
          onFlash={flash}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed inset-x-0 bottom-6 flex justify-center px-4 z-50 pointer-events-none">
          <div className="bp-chip-on rounded-full px-4 py-2 flex items-center gap-2 shadow-lg">
            <Check size={14} strokeWidth={2.5} />
            <span className="text-xs font-medium">{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------- Scan card -----------------------------

// A simple pixel-style diagram of a coffee bag inside a scan frame.
function LabelDiagram() {
  return (
    <svg viewBox="0 0 64 56" width="92" height="80" shapeRendering="crispEdges" aria-hidden="true" style={{ color: "var(--ink)" }}>
      <rect x="18" y="8" width="28" height="42" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="18" y="4" width="28" height="5" fill="currentColor" opacity="0.85" />
      <rect x="23" y="18" width="18" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
      <rect x="25" y="21" width="14" height="2" fill="currentColor" opacity="0.5" />
      <rect x="25" y="25" width="10" height="2" fill="currentColor" opacity="0.4" />
      <rect x="25" y="29" width="12" height="2" fill="currentColor" opacity="0.4" />
      <ellipse cx="32" cy="41" rx="4" ry="3" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
      <line x1="32" y1="38.5" x2="32" y2="43.5" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
      <g stroke="#FF0000" strokeWidth="2" fill="none">
        <path d="M8 14 L8 8 L14 8" />
        <path d="M56 14 L56 8 L50 8" />
        <path d="M8 42 L8 48 L14 48" />
        <path d="M56 42 L56 48 L50 48" />
      </g>
    </svg>
  );
}

function ScanTag({ children }) {
  return (
    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bp-surface border bp-border" style={{ color: "var(--ink)" }}>
      {children}
    </span>
  );
}

function ScanCard({ scanning, scanError, scanPreview, scanExtra, manualMode, onManual, onCamera, onUpload, onScanText, onFile, onRetry, onPasteHint, scanDebug, cameraErr, apiKey, setApiKey, showApiKey, setShowApiKey }) {
  const [labelText, setLabelText] = React.useState("");
  const [keyDraft, setKeyDraft] = React.useState(apiKey || "");
  const [revealKey, setRevealKey] = React.useState(false);
  React.useEffect(() => { setKeyDraft(apiKey || ""); }, [apiKey]);
  return (
    <div className="bp-card rounded-2xl p-5 mb-6">
      <div className="flex items-center gap-2 mb-1">
        <ScanLine size={15} strokeWidth={2.25} style={{ color: "var(--ink)" }} />
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--ink)" }}>
          Start a brew
        </span>
      </div>
      <p className="text-sm bp-muted leading-relaxed mb-4">
        Take a photo of the coffee label and CuppiCat reads the roast, origin, and tasting notes to build a recipe — or add the details manually.
      </p>

      {scanning ? (
        <div className="flex items-center gap-4 bp-surface rounded-xl p-4">
          {scanPreview ? (
            <img src={scanPreview} alt="Coffee label" className="w-16 h-16 rounded-lg object-cover border bp-border" />
          ) : (
            <div className="w-16 h-16 rounded-lg bp-surface border bp-border flex items-center justify-center">
              <Camera size={20} className="bp-muted" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Loader2 size={15} className="animate-spin" style={{ color: "var(--red)" }} />
              <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>Reading the label…</span>
            </div>
            <p className="text-[11px] bp-muted mt-1">Extracting roast, origin, and flavor notes.</p>
          </div>
        </div>
      ) : scanError ? (
        <div className="bp-warn rounded-xl p-4">
          <div className="flex items-start gap-2">
            <ImageOff size={16} className="mt-0.5 shrink-0" style={{ color: "var(--red)" }} />
            <p className="text-xs bp-warn-text leading-relaxed">{scanError}</p>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={onRetry} className="bp-cta rounded-lg px-3 py-2 text-xs font-semibold">Try another photo</button>
            <button onClick={onManual} className="rounded-lg px-3 py-2 text-xs font-semibold border bp-border" style={{ color: "var(--ink)" }}>Add manually</button>
          </div>
        </div>
      ) : (
        <div>
          <div
            onDragOver={(e) => { e.preventDefault(); }}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer?.files?.[0];
              if (f) onFile(f);
            }}
            className="flex flex-col sm:flex-row items-stretch gap-4"
          >
            <div className="flex items-center justify-center bp-surface rounded-xl px-4 py-3 sm:w-32 shrink-0">
              <LabelDiagram />
            </div>
            <div className="flex-1 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={onCamera}
                className="bp-cta rounded-xl px-4 py-3 flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
              >
                <Camera size={16} /> Take a photo
              </button>
              <button
                type="button"
                onClick={onUpload}
                className="rounded-xl px-4 py-3 flex items-center justify-center gap-2 text-sm font-semibold border bp-border transition-colors hover:border-[color:var(--faint)] cursor-pointer"
                style={{ color: "var(--ink)" }}
              >
                <Upload size={16} /> Attach a photo
              </button>
              <button
                type="button"
                onClick={onManual}
                className="text-[12px] bp-muted hover:text-[color:var(--ink)] mt-1 underline underline-offset-2"
              >
                or add it manually
              </button>
            </div>
          </div>

          {/* AI label reading — bring your own Anthropic API key */}
          <div className="mt-3 rounded-xl border bp-border overflow-hidden">
            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              className="w-full flex items-center justify-between px-3 py-2.5 bp-surface"
            >
              <span className="flex items-center gap-2 text-[12px] font-semibold" style={{ color: "var(--ink)" }}>
                <ScanLine size={13} />
                AI label reading
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${apiKey ? "" : "bp-faint"}`} style={apiKey ? { background: "rgba(52,224,192,0.2)", color: "var(--ink)" } : {}}>
                  {apiKey ? "key saved" : "key needed"}
                </span>
              </span>
              <ChevronDown size={15} style={{ transform: showApiKey ? "rotate(180deg)" : "none", transition: "transform .2s", color: "var(--muted)" }} />
            </button>
            {showApiKey && (
              <div className="px-3 py-3 border-t bp-border">
                <p className="text-[11px] bp-muted leading-relaxed mb-2">
                  Photo reading uses Claude's vision model, which needs your own Anthropic API key.
                  Paste it here — it's saved <span style={{ color: "var(--ink)", fontWeight: 600 }}>only on this device</span> (your browser) and used only to read labels. Get one at console.anthropic.com.
                </p>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={revealKey ? "text" : "password"}
                      value={keyDraft}
                      onChange={(e) => setKeyDraft(e.target.value)}
                      placeholder="sk-ant-..."
                      autoComplete="off"
                      spellCheck={false}
                      className="bp-input w-full bp-surface border bp-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[color:var(--ink)] font-mono"
                      style={{ paddingRight: 52 }}
                    />
                    <button
                      type="button"
                      onClick={() => setRevealKey((s) => !s)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold bp-muted px-1.5 py-1"
                    >
                      {revealKey ? "Hide" : "Show"}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setApiKey(keyDraft.trim()); }}
                    disabled={keyDraft.trim() === (apiKey || "")}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold ${keyDraft.trim() !== (apiKey || "") ? "bp-cta" : "bp-surface bp-faint cursor-not-allowed"}`}
                  >
                    Save
                  </button>
                </div>
                {apiKey && (
                  <button
                    type="button"
                    onClick={() => { setApiKey(""); setKeyDraft(""); }}
                    className="text-[11px] bp-muted underline mt-2"
                  >
                    Remove saved key
                  </button>
                )}
                <p className="text-[10px] bp-faint mt-2 leading-relaxed">
                  Note: the key lives in this browser only. Don't use this on a shared or public computer. Each label read costs a small amount on your Anthropic account.
                </p>
              </div>
            )}
          </div>

          <p className="text-[11px] bp-faint mt-3 leading-relaxed">
            You can also drag an image here{onPasteHint ? ", or paste one with ⌘/Ctrl+V" : ""}.
          </p>

          {/* No-permission path: type/paste the label's text */}
          <div className="mt-4 pt-4 border-t bp-border">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] bp-faint mb-2">
              No camera? Type or paste the label
            </p>
            <textarea
              value={labelText}
              onChange={(e) => setLabelText(e.target.value)}
              placeholder="e.g. Ethiopia Guji, light roast, notes of blueberry, jasmine, honey"
              rows={2}
              className="bp-input w-full bp-surface border bp-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[color:var(--ink)] resize-none"
            />
            <button
              type="button"
              onClick={() => onScanText(labelText)}
              disabled={!labelText.trim()}
              className={`mt-2 w-full rounded-xl px-4 py-2.5 flex items-center justify-center gap-2 text-sm font-semibold ${labelText.trim() ? "bp-cta-red" : "bp-surface bp-muted cursor-not-allowed"}`}
            >
              <Sparkles size={15} /> Build recipe from text
            </button>
          </div>

          {scanDebug && (
            <p className="text-[10px] mt-2 font-mono px-2 py-1 rounded bp-surface" style={{ color: "var(--muted)" }}>
              debug: {scanDebug}
            </p>
          )}
          {cameraErr && (
            <p className="text-[11px] mt-2 bp-warn-text">{cameraErr}</p>
          )}
        </div>
      )}

      {scanExtra && !scanning && !scanError && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.14em] bp-faint">Read from label:</span>
          {scanExtra.origin && <ScanTag>{scanExtra.origin}</ScanTag>}
          {scanExtra.process && <ScanTag>{scanExtra.process}</ScanTag>}
          {scanExtra.variety && <ScanTag>{scanExtra.variety}</ScanTag>}
          {scanExtra.confidence != null && (
            <span className="text-[10px] bp-faint">· {Math.round(scanExtra.confidence * 100)}% sure</span>
          )}
        </div>
      )}

      {/* Bean facts — only for scanned/photographed beans */}
      {scanExtra && !scanning && !scanError && beanFacts(scanExtra).length > 0 && (
        <div className="mt-3 rounded-xl p-3" style={{ background: "linear-gradient(135deg, rgba(123,97,255,0.10), rgba(79,195,247,0.08))", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-1.5 mb-1.5">
            <Sparkles size={13} style={{ color: "var(--ink)" }} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--ink)" }}>
              About these beans
            </span>
          </div>
          <ul className="space-y-1.5">
            {beanFacts(scanExtra).map((f, i) => (
              <li key={i} className="text-[12px] bp-muted leading-relaxed flex gap-1.5">
                <span style={{ color: "var(--red)" }}>·</span><span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ----------------------------- Library / share components -----------------------------

function defaultRecipeName({ roast, origin, dripper }) {
  const d = DRIPPERS[dripper]?.label || "Brew";
  return `${origin} ${roast} · ${d}`;
}

function Collapsible({ open, onToggle, icon: Icon, title, count, accentCount, children }) {
  return (
    <div className="bp-card rounded-2xl overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-4"
      >
        <div className="flex items-center gap-2.5">
          <Icon size={16} strokeWidth={2.25} style={{ color: "var(--ink)" }} />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--ink)" }}>
            {title}
          </span>
          <span
            className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${accentCount && count > 0 ? "bg-[#FF0000] text-white" : "bp-surface bp-muted"}`}
          >
            {count}
          </span>
        </div>
        <ChevronDown
          size={16}
          className={`bp-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="px-5 pb-5">{children}</div>}
    </div>
  );
}

function EmptyRow({ text }) {
  return (
    <div className="bp-surface rounded-xl px-4 py-5 text-center">
      <p className="text-xs bp-muted leading-relaxed">{text}</p>
    </div>
  );
}

function RecipeRow({ record, onView, onEdit, onShare, onDelete, onKeep, fromFriend, editing }) {
  const i = record.inputs;
  const g = GRINDERS[i.grinder];
  return (
    <div className={`bp-surface rounded-xl p-3 ${editing ? "ring-2 ring-[#FF0000]" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <button onClick={onView} className="text-left min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>{record.name}</p>
            {editing && (
              <span className="text-[9px] font-bold uppercase tracking-wide text-[#FF0000] shrink-0">Editing</span>
            )}
          </div>
          <p className="text-[11px] bp-muted mt-0.5 truncate">
            {fromFriend && <span className="text-[#FF0000] font-medium">{record.by} · </span>}
            1:{i.ratio} · {i.dose}g/{i.water}g · {i.temp}°C · {i.grind} {g ? g.unit : ""}
          </p>
        </button>
      </div>

      <div className="flex items-center gap-1.5 mt-3">
        <RowBtn icon={ChevronRight} label="View" onClick={onView} />
        {fromFriend ? (
          <RowBtn icon={Bookmark} label="Save" onClick={onKeep} />
        ) : (
          <RowBtn icon={Pencil} label="Edit" onClick={onEdit} />
        )}
        <RowBtn icon={Share2} label="Share" onClick={onShare} />
        <button
          onClick={onDelete}
          aria-label="Delete"
          className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center bp-muted hover:text-[#FF0000] transition-colors"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

function RowBtn({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bp-card bp-border border transition-colors hover:border-[color:var(--faint)]"
      style={{ color: "var(--ink)" }}
    >
      <Icon size={12} /> {label}
    </button>
  );
}

function SaveShareBar({ editingId, defaultName, onSave, onShareCurrent, onCancelEdit, saveLabelOverride }) {
  const [name, setName] = useState(defaultName);
  useEffect(() => { setName(defaultName); }, [defaultName]);

  const saveLabel = editingId ? "Update" : (saveLabelOverride || "Save");

  return (
    <Card className="mt-4">
      <DotLabel icon={Bookmark}>{editingId ? "Update Recipe" : "Save & Share"}</DotLabel>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name this recipe"
          className="bp-input flex-1 bp-surface border bp-border rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-[color:var(--ink)]"
        />
        <div className="flex gap-2">
          <button
            onClick={() => onSave(name.trim() || defaultName)}
            className="bp-cta flex-1 sm:flex-none rounded-xl px-4 py-2.5 flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors"
          >
            {editingId ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
            {saveLabel}
          </button>
          <button
            onClick={onShareCurrent}
            className="rounded-xl px-4 py-2.5 flex items-center justify-center gap-1.5 text-sm font-semibold border bp-border transition-colors hover:border-[color:var(--faint)]"
            style={{ color: "var(--ink)" }}
          >
            <Share2 size={15} /> Share
          </button>
        </div>
      </div>
      {editingId && (
        <button onClick={onCancelEdit} className="mt-2 text-[11px] bp-muted hover:text-[color:var(--ink)]">
          Cancel edit
        </button>
      )}
    </Card>
  );
}

// ----------------------------- CuppiCat pixel logo -----------------------------
// Symmetric 8-bit cat head with sunglasses. Static, pastel-blue.
function CuppiCatLogo({ size = 42 }) {
  const W = 18, H = 16;
  const rows = [
    "110000000000000011",
    "111000000000000111",
    "110100000000001011",
    "100110000000011001",
    "100001000000100001",
    "010000100001000010",
    "001000000000000100",
    "001011100001110100",
    "001011110011110100",
    "001011100001110100",
    "001000000000000100",
    "101000011110000101",
    "001000110011000100",
    "000100000000001000",
    "000010000000010000",
    "000001111111100000",
  ];
  const PASTEL = "var(--page-ink)";
  const cells = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (rows[y][x] === "1") {
        cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={PASTEL} />);
      }
    }
  }
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={size * (W / H)}
      height={size}
      shapeRendering="crispEdges"
      className="shrink-0"
      style={{ display: "block" }}
      aria-label="CuppiCat logo"
    >
      {cells}
    </svg>
  );
}

// ----------------------------- 8-bit wordmark -----------------------------
// Each glyph is a 5-wide x 7-tall pixel matrix. Rendered in currentColor.
const PIXEL_GLYPHS = {
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  p: ["00000", "00000", "11110", "10001", "11110", "10000", "10000"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  t: ["00100", "00100", "11111", "00100", "00100", "00101", "00010"],
  i: ["00100", "00000", "00100", "00100", "00100", "00100", "00100"],
};

function PixelText({ text, scale = 4, gap = 1, color = "var(--page-ink)", iridescent = false }) {
  const cols = 5, rowsN = 7;
  const gradId = React.useMemo(() => "bpgrad-" + Math.random().toString(36).slice(2, 8), []);
  // compute total width
  const letters = text.split("");
  let width = 0;
  letters.forEach((ch, i) => {
    width += cols;
    if (i < letters.length - 1) width += gap;
  });
  const fillVal = iridescent ? `url(#${gradId})` : "currentColor";
  const rects = [];
  let cursor = 0;
  letters.forEach((ch) => {
    const g = PIXEL_GLYPHS[ch];
    if (g) {
      for (let y = 0; y < rowsN; y++) {
        for (let x = 0; x < cols; x++) {
          if (g[y][x] === "1") {
            rects.push(
              <rect key={`${ch}-${cursor}-${x}-${y}`} x={cursor + x} y={y} width={1} height={1} fill={fillVal} />
            );
          }
        }
      }
    }
    cursor += cols + gap;
  });
  return (
    <svg
      viewBox={`0 0 ${width} ${rowsN}`}
      width={width * scale}
      height={rowsN * scale}
      shapeRendering="crispEdges"
      style={{ color, display: "block" }}
      aria-label={text}
    >
      {iridescent && (
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A06BFF">
              <animate attributeName="stop-color" values="#A06BFF;#4FC3F7;#34E0C0;#FF6FB5;#A06BFF" dur="6s" repeatCount="indefinite" />
            </stop>
            <stop offset="50%" stopColor="#4FC3F7">
              <animate attributeName="stop-color" values="#4FC3F7;#34E0C0;#FF6FB5;#A06BFF;#4FC3F7" dur="6s" repeatCount="indefinite" />
            </stop>
            <stop offset="100%" stopColor="#34E0C0">
              <animate attributeName="stop-color" values="#34E0C0;#FF6FB5;#A06BFF;#4FC3F7;#34E0C0" dur="6s" repeatCount="indefinite" />
            </stop>
          </linearGradient>
        </defs>
      )}
      {rects}
    </svg>
  );
}


// Brand glyphs (Lucide has no brand logos). Simplified, recognizable marks.
const Brand = {
  whatsapp: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.8 14.16c-.24.68-1.42 1.32-1.96 1.36-.5.05-.97.24-3.27-.68-2.76-1.09-4.5-3.93-4.64-4.11-.14-.18-1.11-1.48-1.11-2.82s.7-2 .95-2.27c.24-.27.53-.34.71-.34l.5.01c.16.01.38-.06.59.45.24.58.81 2 .88 2.14.07.14.12.31.02.49-.09.18-.14.29-.27.45-.14.16-.29.36-.41.48-.14.14-.28.29-.12.57.16.27.71 1.17 1.53 1.9 1.05.94 1.94 1.23 2.21 1.37.27.14.43.12.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.22.61-.13.25.09 1.59.75 1.86.89.27.14.45.2.52.31.07.12.07.65-.17 1.32z"/></svg>
  ),
  messenger: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.42 3.14 7.16.16.14.26.35.27.57l.05 1.78c.02.57.6.94 1.12.71l1.99-.88c.17-.07.36-.09.54-.04 1.21.33 2.5.46 3.8.4C17.64 22.1 22 17.97 22 12.4 22 6.83 17.64 2 12 2zm6 7.6-2.94 4.66c-.47.74-1.47.93-2.18.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66c.47-.74 1.47-.93 2.18-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63z"/></svg>
  ),
  telegram: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M21.94 4.64 18.64 20c-.24 1.1-.9 1.37-1.82.85l-5.04-3.71-2.43 2.34c-.27.27-.5.5-1.02.5l.36-5.13L17.04 6.6c.4-.36-.09-.56-.62-.2L6.84 12.58 1.9 11.03c-1.08-.34-1.1-1.08.22-1.6l19.32-7.45c.9-.34 1.68.2 1.39 1.66z"/></svg>
  ),
  x: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M18.9 2H22l-7.5 8.58L23.3 22h-6.9l-5.4-7.06L4.8 22H1.7l8.03-9.18L.9 2h7.07l4.88 6.45L18.9 2zm-1.21 18h1.71L6.4 3.7H4.56L17.69 20z"/></svg>
  ),
  facebook: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.08 24 18.09 24 12.07z"/></svg>
  ),
  reddit: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M24 11.78a2.34 2.34 0 0 0-4-1.65 11.5 11.5 0 0 0-6.18-1.96l1.05-4.95 3.44.73a1.67 1.67 0 1 0 .18-.84l-3.84-.82a.42.42 0 0 0-.5.32l-1.17 5.5a11.6 11.6 0 0 0-6.27 1.96 2.34 2.34 0 1 0-2.58 3.84 4.6 4.6 0 0 0-.06.72c0 3.64 4.24 6.6 9.47 6.6s9.47-2.96 9.47-6.6c0-.24-.02-.48-.06-.72A2.34 2.34 0 0 0 24 11.78zM7.5 13.45a1.67 1.67 0 1 1 3.33 0 1.67 1.67 0 0 1-3.33 0zm9.32 4.42c-1.15 1.15-3.35 1.24-4 1.24s-2.85-.09-4-1.24a.43.43 0 0 1 .61-.61c.73.73 2.28.98 3.39.98s2.66-.25 3.39-.98a.43.43 0 1 1 .61.61zm-.31-2.75a1.67 1.67 0 1 1 0-3.34 1.67 1.67 0 0 1 0 3.34z"/></svg>
  ),
  instagram: (p) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>
  ),
};

const CHANNEL_META = {
  WhatsApp: { glyph: Brand.whatsapp, color: "#25D366" },
  Messenger: { glyph: Brand.messenger, color: "#0084FF" },
  Telegram: { glyph: Brand.telegram, color: "#229ED9" },
  "X / Twitter": { glyph: Brand.x, color: "var(--ink)" },
  Facebook: { glyph: Brand.facebook, color: "#1877F2" },
  Instagram: { glyph: Brand.instagram, color: "#E1306C" },
  Reddit: { glyph: Brand.reddit, color: "#FF4500" },
};

function ShareSheet({ record, onClose, onCopyLink, onCopyText, onFlash }) {
  const link = buildShareLink(record);
  const text = encodeURIComponent(shareText(record));
  const encLink = encodeURIComponent(link);

  // Channel deep-links. These open the respective app/site with the recipe prefilled.
  const channels = [
    { label: "WhatsApp", href: `https://wa.me/?text=${text}%0A${encLink}` },
    { label: "Messenger", href: `https://www.facebook.com/dialog/send?link=${encLink}&app_id=0&redirect_uri=${encLink}` },
    { label: "Telegram", href: `https://t.me/share/url?url=${encLink}&text=${text}` },
    { label: "X / Twitter", href: `https://twitter.com/intent/tweet?text=${text}&url=${encLink}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encLink}` },
    { label: "Instagram", href: `https://www.instagram.com/`, copyFirst: true },
    { label: "Reddit", href: `https://www.reddit.com/submit?url=${encLink}&title=${encodeURIComponent(record.name)}` },
    { label: "Email", icon: Mail, color: "var(--ink)", href: `mailto:?subject=${encodeURIComponent(record.name + " · CuppiCat")}&body=${text}%0A%0A${encLink}` },
    { label: "Messages", icon: MessageCircle, color: "#34DA50", href: `sms:?&body=${text}%0A${encLink}` },
  ];

  // Instagram has no web prefill; copy recipe so the user can paste into a post/DM.
  async function handleChannel(c, e) {
    if (c.copyFirst) {
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(decodeURIComponent(text) + "\n" + link);
        onFlash && onFlash("Recipe copied — paste it into Instagram");
      } catch { /* ignore */ }
      window.open(c.href, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bp-card rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md p-5 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--ink)" }}>
            Share recipe
          </span>
          <button onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full flex items-center justify-center bp-surface bp-muted">
            <X size={15} />
          </button>
        </div>
        <p className="text-sm font-bold mb-4" style={{ color: "var(--ink)" }}>{record.name}</p>

        {/* Quick copy actions */}
        <div className="grid grid-cols-2 gap-2 mb-5">
          <button onClick={onCopyLink} className="bp-cta rounded-xl py-2.5 flex items-center justify-center gap-1.5 text-sm font-semibold">
            <Link2 size={15} /> Copy link
          </button>
          <button onClick={onCopyText} className="rounded-xl py-2.5 flex items-center justify-center gap-1.5 text-sm font-semibold border bp-border" style={{ color: "var(--ink)" }}>
            <Download size={15} /> Copy recipe
          </button>
        </div>

        {/* Channels with brand icons */}
        <p className="text-[10px] uppercase tracking-[0.15em] bp-faint mb-3">Send to an app</p>
        <div className="grid grid-cols-4 gap-3">
          {channels.map((c) => {
            const meta = CHANNEL_META[c.label];
            const Glyph = meta?.glyph;
            const LucideIcon = c.icon;
            const color = meta?.color || c.color || "var(--ink)";
            return (
              <a
                key={c.label}
                href={c.href}
                onClick={(e) => handleChannel(c, e)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 group"
              >
                <span
                  className="w-12 h-12 rounded-2xl flex items-center justify-center border bp-border bp-surface transition-transform group-hover:-translate-y-0.5 group-active:scale-95"
                  style={{ color }}
                >
                  {Glyph ? <Glyph width={22} height={22} /> : LucideIcon ? <LucideIcon size={21} /> : null}
                </span>
                <span className="text-[10px] font-medium bp-muted text-center leading-tight">{c.label}</span>
              </a>
            );
          })}
        </div>

        <p className="text-[10px] bp-faint mt-5 leading-relaxed">
          Tip: on a phone, the Share button uses your system sheet — AirDrop, Quick Share, and every messaging app you have installed. This panel is the desktop fallback.
        </p>
      </div>
    </div>
  );
}

// ----------------------------- Sub-views -----------------------------

function FeedbackBtn({ label, sub, active, onClick, good }) {
  return (
    <button
      onClick={onClick}
      className={`px-2 py-2.5 rounded-xl border text-center transition-colors
        ${active
          ? good ? "bp-chip-on" : "bg-[#FF0000] text-white border-[#FF0000]"
          : "bp-surface bp-border hover:border-[color:var(--faint)]"}`}
    >
      <span className="block text-[11px] font-semibold leading-tight">{label}</span>
      {sub && <span className={`block text-[9px] mt-0.5 ${active ? "text-white/70" : "bp-faint"}`}>{sub}</span>}
    </button>
  );
}

// ----------------------------- Star rating -----------------------------
function StarRating({ value, onChange }) {
  const [hover, setHover] = React.useState(0);
  const labels = ["", "Off", "Meh", "Okay", "Good", "Amazing"];
  const shown = hover || value;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n <= shown;
          return (
            <button
              key={n}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => onChange(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              className="p-1 transition-transform active:scale-90"
              style={{ transform: on ? "scale(1.05)" : "scale(1)" }}
            >
              <Star
                size={32}
                strokeWidth={1.75}
                style={{
                  color: on ? "#FFB300" : "var(--faint)",
                  fill: on ? "#FFC83D" : "transparent",
                  filter: on ? "drop-shadow(0 2px 6px rgba(255,180,0,0.45))" : "none",
                  transition: "all 0.15s",
                }}
              />
            </button>
          );
        })}
      </div>
      <span className="text-xs font-semibold" style={{ color: shown ? "var(--ink)" : "var(--faint)" }}>
        {shown ? labels[shown] : "Tap to rate"}
      </span>
    </div>
  );
}

// ----------------------------- Pour guide (real-time) -----------------------------
function PourGuide({ recipe, onClose, onDone }) {
  const pours = recipe.pours;
  const [running, setRunning] = React.useState(false);
  const [elapsed, setElapsed] = React.useState(0); // seconds
  const [done, setDone] = React.useState(false);
  const [waitingDrain, setWaitingDrain] = React.useState(false); // steep finished, awaiting user
  const rafRef = React.useRef(null);
  const startRef = React.useRef(0);

  // total time = last pour's at + its duration
  const total = pours.length ? pours[pours.length - 1].at + (pours[pours.length - 1].dur || 30) : recipe.totalTime;

  // current step index based on elapsed
  let stepIdx = 0;
  for (let i = 0; i < pours.length; i++) {
    if (elapsed >= pours[i].at) stepIdx = i;
  }
  const step = pours[stepIdx];
  const nextAt = pours[stepIdx + 1] ? pours[stepIdx + 1].at : total;
  const stepRemain = Math.max(0, Math.ceil(nextAt - elapsed));
  const prevStepRef = React.useRef(-1);
  const alarmFiredRef = React.useRef(false);
  const audioCtxRef = React.useRef(null);
  const alarmNodesRef = React.useRef([]);

  // Create/resume audio on a user gesture so the alarm can sound later despite
  // autoplay restrictions.
  function primeAudio() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
    } catch { /* no audio */ }
  }

  // cute, minimal music-box chime
  function stopAlarm() {
    const list = alarmNodesRef.current;
    alarmNodesRef.current = [];
    const now = audioCtxRef.current ? audioCtxRef.current.currentTime : 0;
    list.forEach((o) => {
      try { o.stop(now); } catch { /* */ }
    });
  }

  function playAlarm() {
    try {
      primeAudio();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      stopAlarm(); // clear any in-flight notes
      const nodes = [];
      const note = (t, freq, dur = 0.6, vol = 0.22) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o.type = "triangle"; o.frequency.value = freq;
        o2.type = "sine"; o2.frequency.value = freq * 2.01;
        o.connect(g); o2.connect(g2);
        g.connect(ctx.destination); g2.connect(ctx.destination);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g2.gain.setValueAtTime(0.0001, t);
        g2.gain.exponentialRampToValueAtTime(vol * 0.25, t + 0.015);
        g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.7);
        o.start(t); o.stop(t + dur);
        o2.start(t); o2.stop(t + dur);
        nodes.push(o, o2);
      };
      // one bar of the cute melody (~2s): E5 A5 C#6 ... soft A4 confirm
      const bar = (n) => {
        note(n, 659.25, 0.5);
        note(n + 0.16, 880.0, 0.5);
        note(n + 0.32, 1108.73, 0.85);
        note(n + 0.62, 440.0, 0.7, 0.14);
        // a little falling tail to make the loop feel musical
        note(n + 1.05, 987.77, 0.45, 0.18);
        note(n + 1.25, 659.25, 0.6, 0.16);
      };
      const start = ctx.currentTime + 0.02;
      const BAR = 1.9;
      // repeat for at least ~8 seconds (5 bars ≈ 9.5s)
      for (let i = 0; i < 5; i++) bar(start + i * BAR);
      alarmNodesRef.current = nodes;
    } catch { /* no audio */ }
  }

  React.useEffect(() => {
    if (!running) return;
    startRef.current = performance.now() - elapsed * 1000;
    const tick = () => {
      const e = (performance.now() - startRef.current) / 1000;
      // steep alarm: when steeping completes, ring and PAUSE — wait for the user
      // to press "Drain now" (they may be away while it steeps).
      if (recipe.steepAlarm && !alarmFiredRef.current && e >= recipe.steepAlarm) {
        alarmFiredRef.current = true;
        setElapsed(recipe.steepAlarm);   // freeze exactly at steep end
        setRunning(false);
        setWaitingDrain(true);
        playAlarm();
        haptic("chime");
        return;                          // stop the loop; user resumes manually
      }
      setElapsed(e);
      if (e >= total) {
        setRunning(false);
        setDone(true);
        haptic("success");
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => rafRef.current && cancelAnimationFrame(rafRef.current);
  }, [running]); // eslint-disable-line

  // haptic buzz when entering a new step
  React.useEffect(() => {
    if (running && stepIdx !== prevStepRef.current) {
      prevStepRef.current = stepIdx;
      haptic("step");
    }
  }, [stepIdx, running]);

  // close the audio context when the guide unmounts
  React.useEffect(() => {
    return () => {
      try { stopAlarm(); } catch { /* */ }
      try { if (audioCtxRef.current) audioCtxRef.current.close(); } catch { /* */ }
    };
  }, []);

  const progress = Math.min(1, elapsed / total);
  const targetNow = step ? step.to : recipe.water;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col" style={{ background: "var(--bg)" }}>
      {/* header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bp-border">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--page-ink)" }}>
          Pouring Guide
        </span>
        <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bp-surface flex items-center justify-center" style={{ color: "var(--page-ink)" }}>
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6 flex flex-col items-center justify-center max-w-md mx-auto w-full">
        {!done ? (
          <>
            {/* big timer ring */}
            <div className="relative w-56 h-56 mb-6">
              <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
                <circle cx="100" cy="100" r="90" fill="none" stroke="var(--track)" strokeWidth="6" />
                <circle
                  cx="100" cy="100" r="90" fill="none" stroke="url(#bpGuideGrad)" strokeWidth="6" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 90}
                  strokeDashoffset={(1 - progress) * 2 * Math.PI * 90}
                  style={{ transition: "stroke-dashoffset 0.1s linear" }}
                />
                <defs>
                  <linearGradient id="bpGuideGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#7B61FF" />
                    <stop offset="50%" stopColor="#4FC3F7" />
                    <stop offset="100%" stopColor="#34E0C0" />
                  </linearGradient>
                </defs>
              </svg>
              {/* center content */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <PourDiagram kind={step ? step.kind : "center"} size={64} animated={running} />
                <span className="text-3xl font-bold tabular-nums mt-2" style={{ color: "var(--page-ink)" }}>
                  {fmtTime(Math.floor(elapsed))}
                </span>
                <span className="text-[11px] bp-faint">of {fmtTime(total)}</span>
              </div>
            </div>

            {/* current step */}
            <div className="text-center mb-2">
              <div className="flex items-center justify-center gap-2">
                <span className="text-lg font-bold" style={{ color: "var(--page-ink)" }}>{step ? step.name : "Ready"}</span>
                {running && <span className="text-sm font-semibold px-2 py-0.5 rounded-full bp-surface tabular-nums" style={{ color: "var(--page-ink)" }}>{stepRemain}s</span>}
              </div>
              <p className="text-sm bp-muted mt-1">{step ? step.note : "Press start when your gear is ready"}</p>
              {recipe.steepAlarm && (
                <button
                  type="button"
                  onClick={() => { primeAudio(); if (alarmNodesRef.current.length) { stopAlarm(); } else { playAlarm(); haptic("chime"); } }}
                  className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full bp-surface border bp-border"
                  style={{ color: "var(--ink)" }}
                >
                  <span style={{ fontSize: 12 }}>⏰</span>
                  <span className="text-[11px] font-medium">Pauses & rings at {fmtTime(recipe.steepAlarm)} · tap to preview</span>
                </button>
              )}
              <div className="flex items-baseline justify-center gap-1.5 mt-2">
                <span className="text-xs bp-faint uppercase tracking-wide">Pour to</span>
                <span className="text-2xl font-bold tabular-nums" style={{ color: "var(--page-ink)" }}>{targetNow}g</span>
              </div>
            </div>

            {/* step pips */}
            <div className="flex items-center gap-1.5 mb-7">
              {pours.map((p, i) => (
                <div key={i} className="h-1.5 rounded-full transition-all" style={{
                  width: i === stepIdx ? 22 : 8,
                  background: i <= stepIdx ? "#FF3B3B" : "var(--track)",
                }} />
              ))}
            </div>

            {/* controls */}
            {waitingDrain ? (
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="text-center">
                  <p className="text-base font-bold" style={{ color: "var(--page-ink)" }}>Steep complete ☕</p>
                  <p className="text-sm bp-muted mt-1 max-w-xs">Take your time. When you're ready, drain the dripper and continue.</p>
                </div>
                <button
                  onClick={() => {
                    haptic("bump");
                    stopAlarm();
                    setWaitingDrain(false);
                    setRunning(true); // resume into the Release / draw-down step
                  }}
                  className="bp-cta-red w-full max-w-xs rounded-2xl py-4 flex items-center justify-center gap-2 text-base font-bold shadow-lg active:scale-[0.98] transition-transform"
                >
                  <Play size={20} fill="#fff" /> Drain now & continue
                </button>
                <button
                  onClick={() => { stopAlarm(); setWaitingDrain(false); setDone(true); haptic("success"); }}
                  className="text-xs bp-muted underline"
                >
                  I've finished — skip to rating
                </button>
              </div>
            ) : (
            <div className="flex items-center gap-4">
              <button
                onClick={() => { haptic("tick"); stopAlarm(); setElapsed(0); setRunning(false); setWaitingDrain(false); prevStepRef.current = -1; alarmFiredRef.current = false; }}
                className="w-12 h-12 rounded-full bp-surface flex items-center justify-center"
                style={{ color: "var(--page-ink)" }}
                aria-label="Reset"
              >
                <RotateCw size={18} />
              </button>
              <button
                onClick={() => { haptic("bump"); primeAudio(); setRunning((r) => !r); }}
                className="w-20 h-20 rounded-full bp-cta-red flex items-center justify-center shadow-lg active:scale-95 transition-transform"
                aria-label={running ? "Pause" : "Start"}
              >
                {running ? <Pause size={30} fill="#fff" /> : <Play size={30} fill="#fff" style={{ marginLeft: 3 }} />}
              </button>
              <button
                onClick={() => {
                  haptic("tick");
                  const next = pours[stepIdx + 1];
                  if (next) {
                    setElapsed(next.at);
                    // re-anchor the running clock so it continues from the new time
                    if (running) startRef.current = performance.now() - next.at * 1000;
                  } else { setRunning(false); setDone(true); haptic("success"); }
                }}
                className="w-12 h-12 rounded-full bp-surface flex items-center justify-center"
                style={{ color: "var(--page-ink)" }}
                aria-label="Skip step"
              >
                <SkipForward size={18} />
              </button>
            </div>
            )}
          </>
        ) : (
          <div className="text-center">
            <div className="w-20 h-20 rounded-full bp-cta-red flex items-center justify-center mx-auto mb-5">
              <Check size={36} strokeWidth={3} color="#fff" />
            </div>
            <h3 className="text-2xl font-bold mb-1" style={{ color: "var(--page-ink)" }}>Brew complete</h3>
            <p className="text-sm bp-muted mb-7 max-w-xs">
              Give it a gentle swirl and let it settle. Now rate how it tastes so CuppiCat can dial in your next cup.
            </p>
            <button onClick={onDone} className="bp-cta rounded-xl px-6 py-3 text-sm font-semibold inline-flex items-center gap-2">
              Rate my cup <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------- Pour diagrams -----------------------------
// Top-view pour patterns. The directional line fades behind the moving head,
// so you can see which way to pour. Animated `dash` motion when `animated`.
function PourDiagram({ kind, size = 44, animated = false }) {
  const accent = "#FF3B3B";
  const water = "#5BB8F0";
  // one simple, consistent motion class for all (gentle pulse) + flowing line
  const pulse = animated ? "bp-anim-soft" : "";
  const flow = animated ? "bp-pour-dash" : "";
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} className="shrink-0" style={{ display: "block", color: "var(--ink)" }} aria-hidden="true">
      {/* brewer rim — top view */}
      <circle cx="22" cy="22" r="17" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.3" />
      <circle cx="22" cy="22" r="17" fill={water} opacity="0.06" />

      {kind === "bloom" && (
        <g className={pulse} style={{ transformOrigin: "22px 22px" }}>
          <circle cx="22" cy="22" r="3.5" fill={accent} />
          <circle cx="22" cy="22" r="8" fill="none" stroke={water} strokeWidth="2" opacity="0.55" />
        </g>
      )}

      {kind === "spiral" && (
        <g>
          <path d="M22 22 a2 2 0 1 1 2.2 1.6 a5 5 0 1 1 -6.5 1.4 a8.5 8.5 0 1 1 11.5 2.2 a12 12 0 1 1 -2 4"
                fill="none" stroke={water} strokeWidth="2.4" strokeLinecap="round"
                strokeDasharray="14 60" className={flow} />
          <circle cx="22" cy="22" r="2.2" fill={accent} />
        </g>
      )}

      {kind === "ring" && (
        <g>
          <circle cx="22" cy="22" r="11" fill="none" stroke={water} strokeWidth="2.6" strokeLinecap="round"
                  strokeDasharray="16 55" className={flow} />
        </g>
      )}

      {kind === "center" && (
        <g className={pulse} style={{ transformOrigin: "22px 22px" }}>
          <circle cx="22" cy="22" r="3.2" fill={accent} />
          <circle cx="22" cy="22" r="7" fill="none" stroke={water} strokeWidth="2" opacity="0.5" />
        </g>
      )}

      {kind === "fill" && (
        <g>
          <circle cx="22" cy="22" r="13" fill={water} opacity="0.28" className={pulse} style={{ transformOrigin: "22px 22px" }} />
          <circle cx="22" cy="22" r="2" fill={accent} />
        </g>
      )}

      {kind === "steep" && (
        <g>
          {/* full water + clock to signal waiting */}
          <circle cx="22" cy="22" r="13" fill={water} opacity="0.3" />
          <g className={pulse} style={{ transformOrigin: "22px 22px" }}>
            <circle cx="22" cy="22" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <line x1="22" y1="22" x2="22" y2="17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="22" y1="22" x2="26" y2="23.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </g>
      )}

      {kind === "release" && (
        <g className={pulse} style={{ transformOrigin: "22px 22px" }}>
          {/* drain down arrow */}
          <circle cx="22" cy="22" r="11" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.4" />
          <line x1="22" y1="13" x2="22" y2="27" stroke={water} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M17 23 l5 5 l5 -5" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {kind === "press" && (
        <g className={pulse} style={{ transformOrigin: "22px 22px" }}>
          <circle cx="22" cy="22" r="11" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.5" />
          <path d="M16 20 l6 5 l6 -5" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

function RecipeView({ recipe, title, version, accent, onStartGuide }) {
  return (
    <Card className={accent ? "bp-card-accent" : ""}>
      <div className="flex items-start justify-between mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${accent ? "bg-[#FF0000] text-white" : "bp-chip-on"}`}>
              {version}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] bp-faint">Recipe</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 justify-end bp-faint">
            <Timer size={13} />
            <span className="text-[11px] uppercase tracking-wide">Total</span>
          </div>
          <span className="text-2xl font-bold tabular-nums">{fmtTime(recipe.totalTime)}</span>
        </div>
      </div>

      {/* key stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
        <Stat label="Coffee" value={`${recipe.dose}g`} icon={Coffee} />
        <Stat label="Water" value={`${recipe.water}g`} icon={Droplet} />
        <Stat label="Ratio" value={`1:${recipe.ratio}`} icon={Scale} />
        <Stat label="Temp" value={`${recipe.temp}°C`} icon={Thermometer} />
      </div>

      <div className="bp-surface rounded-xl p-3 mb-3 flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-wide bp-faint">Grind</p>
          <p className="text-sm font-semibold">{recipe.grind} {recipe.grinder.unit} · {recipe.coarse.label}</p>
        </div>
        <span className="text-xs bp-muted tabular-nums">{recipe.coarse.micron}</span>
      </div>

      <div className="bp-surface rounded-xl p-3 mb-5 flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-wide bp-faint">Brewer</p>
          <p className="text-sm font-semibold">{recipe.dripper.label}</p>
        </div>
        <span className="text-xs bp-muted text-right">
          {recipe.filter.label === "None / If ever" ? "No paper" : recipe.filter.label}
        </span>
      </div>

      {/* warnings */}
      {recipe.warnings.map((w, i) => (
        <div key={i} className="flex items-start gap-2 bp-warn rounded-xl p-3 mb-3">
          <AlertTriangle size={15} className="text-[#FF0000] mt-0.5 shrink-0" />
          <p className="text-xs bp-warn-text leading-relaxed">{w}</p>
        </div>
      ))}

      {/* Preset rationale note */}
      {recipe.preset && (
        <div className="rounded-xl p-3 mb-4" style={{ background: "linear-gradient(135deg, rgba(123,97,255,0.10), rgba(52,224,192,0.08))", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-1.5 mb-1">
            <Sparkles size={13} style={{ color: "var(--ink)" }} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--ink)" }}>
              Why this preset
            </span>
          </div>
          <p className="text-[12px] bp-muted leading-relaxed">{recipe.preset}</p>
        </div>
      )}

      <p className="text-xs bp-muted italic mb-5 leading-relaxed">{recipe.rationale}</p>

      {/* Start guide button */}
      {onStartGuide && (
        <button
          onClick={() => { haptic("bump"); onStartGuide(); }}
          className="bp-cta-red w-full rounded-xl py-3 flex items-center justify-center gap-2 text-sm font-semibold mb-5"
        >
          <PlayCircle size={16} /> Start pouring guide
        </button>
      )}

      {/* pour schedule */}
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] mb-3">Pour Schedule</p>
      <div className="relative pl-5">
        <div className="absolute left-[5px] top-1.5 bottom-1.5 w-px" style={{background:"var(--border)"}} />
        {recipe.pours.map((p, i) => (
          <div key={i} className="relative mb-4 last:mb-0">
            <div className={`absolute -left-5 top-1 w-2.5 h-2.5 rounded-full border-2 ${i === 0 ? "border-[#FF0000] bg-[#FF0000]" : "bp-dot-node"}`} />
            <div className="flex items-start gap-3">
              <PourDiagram kind={p.kind} size={40} />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold">{p.name}</span>
                  <span className="text-xs bp-faint tabular-nums">{fmtTime(p.at)}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs bp-muted">Pour to</span>
                  <span className="text-sm font-bold tabular-nums">{p.to}g</span>
                </div>
                <p className="text-[11px] bp-faint mt-0.5">{p.note}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-2 mt-5 pt-4 border-t bp-border">
        <Wind size={14} className="bp-faint mt-0.5 shrink-0" />
        <p className="text-xs bp-muted leading-relaxed">{recipe.agitation}</p>
      </div>
    </Card>
  );
}

function PixelLoader() {
  // 5x5 dot-matrix wave; each dot delayed by its diagonal position (Nothing-style)
  const cells = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const delay = ((r + c) % 5) * 0.12;
      // a couple of accent pixels forming a tiny cup silhouette
      const red = (r === 1 && c === 2) || (r === 3 && c === 1);
      cells.push(
        <span
          key={`${r}-${c}`}
          className={`bp-dot${red ? " red" : ""}`}
          style={{ animationDelay: `${delay}s` }}
        />
      );
    }
  }

  const [msg, setMsg] = useState(0);
  const lines = [
    "Reading bean profile",
    "Modelling extraction",
    "Balancing pours",
    "Plotting brew print",
  ];
  React.useEffect(() => {
    const id = setInterval(() => setMsg((m) => (m + 1) % lines.length), 420);
    return () => clearInterval(id);
  }, []);

  return (
    <Card className="mt-8">
      <div className="flex flex-col items-center justify-center py-6">
        <div className="relative">
          <div className="bp-grid">{cells}</div>
          {/* dripping accent */}
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2">
            <span className="bp-drip" />
          </div>
        </div>
        <div className="mt-8 flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.25em]" style={{ color: "var(--ink)" }}>
            {lines[msg]}
          </span>
          <span className="bp-faint">·</span>
          <span className="text-[11px] font-mono tabular-nums bp-faint">
            {String(Math.round((msg + 1) * 25)).padStart(3, "0")}%
          </span>
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value, icon: Icon }) {
  return (
    <div className="bp-surface rounded-xl p-3">
      <div className="flex items-center gap-1 bp-faint mb-1">
        <Icon size={12} />
        <span className="text-[10px] uppercase tracking-wide">{label}</span>
      </div>
      <span className="text-lg font-bold tabular-nums">{value}</span>
    </div>
  );
}
