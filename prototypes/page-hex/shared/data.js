export const ME = {
  name: "Brandon Randle",
  short: "Brandon",
  school: "CS + Math @ LSU",
  seeking: "Summer 2027 internship",
  role: "Data Acquisition Lead, LSU Formula SAE",
  origin: "FRC 3039: reached Worlds (Newton field, 2023)",
  headshot: "/assets/headshot.png",
  links: {
    linkedin: "https://www.linkedin.com/in/brandon-randle-link/",
    github: "https://github.com/cordialApple",
    resume: "/resume.pdf",
    contact: "mailto:brandon.randle1@lsu.edu",
  },
};

const TIERS = [[2, "bronze"], [3, "silver"], [4, "gold"]];

export const DISCIPLINES = {
  fullstack: {
    name: "Full-Stack", color: "#2E9BFF", class: "knight",
    blurb: "React and Electron front ends on Python, Node and .NET back ends, with Postgres or SQLite underneath.",
    icon: ["11111", ".....", "11111", ".....", "11111"],
  },
  dataeng: {
    name: "Data Engineering", color: "#37E0A0", class: "engineer",
    blurb: "Ingest raw logger files and message streams, type them, load them into SQL, serve them to dashboards.",
    icon: ["111..", "..1..", "..111", "....1", "11111"],
  },
  datasci: {
    name: "Data Science", color: "#FF5CB1", class: "mage",
    blurb: "pandas and notebooks on real sensor and incident data, ending in a finding someone can act on.",
    icon: ["....1", "..1.1", "..1.1", "1.1.1", "11111"],
  },
  systems: {
    name: "Systems Programming", short: "Systems", color: "#FFB547", class: "ninja",
    blurb: "C++ and Win32 down to the ETW trace. Measure first, then cut the hot path.",
    icon: ["1.1.1", "11111", "1...1", "11111", "1.1.1"],
  },
  ai: {
    name: "AI Engineering", color: "#B061FF", class: "robot",
    blurb: "MCP servers, the Claude API and local Ollama models. The model writes; the code checks its sources.",
    icon: ["..1..", "1.1.1", ".111.", "1.1.1", "..1.."],
  },
};
for (const d of Object.values(DISCIPLINES)) d.tiers = TIERS;
export const TRAITS = DISCIPLINES;
export const DISC_ORDER = ["fullstack", "dataeng", "datasci", "systems", "ai"];

export const SKILL_GROUPS = [
  ["LANGUAGES", { python: "Python", sql: "SQL", csharp: "C# / .NET", ts: "TypeScript", cpp: "C++" }],
  ["FRONT END", { react: "React", electron: "Electron", maui: ".NET MAUI" }],
  ["BACK END · DATA", { fastapi: "FastAPI", postgres: "PostgreSQL", sqlite: "SQLite", sqlserver: "SQL Server", mqtt: "MQTT", yjs: "Yjs + WebSockets" }],
  ["ANALYSIS", { pandas: "pandas", jupyter: "Jupyter", spark: "PySpark", powerbi: "Power BI" }],
  ["AI", { mcp: "MCP", claude: "Claude API", ollama: "Ollama" }],
  ["SYSTEMS · TOOLING", { win32: "Win32 / ETW", docker: "Docker", gha: "GitHub Actions", pytest: "pytest", playwright: "Playwright" }],
];
export const SKILLS = Object.assign({}, ...SKILL_GROUPS.map(([, s]) => s));

export const UNITS = [
  {
    id: "peekbar", name: "Peekbar", cost: 4, stars: 3, hex: [3, 3],
    disc: ["systems"],
    skills: ["cpp", "win32"],
    emblem: ["..1..", ".11..", "11111", "..11.", "..1.."],
    win: "Tab activation 539 → 95 ms",
    metric: "5.7× faster median, ETW-traced",
    facts: ["539 → 95 ms median", "injection 137 → 20 ms", "24-tab window, 66 clicks, 0 failures"],
    dmg: "5.7×",
    foe: "UIA tree walk",
    detail: "Native Windows tool that keeps minimized browser tabs in the taskbar gap. Traced the lag to a UI Automation tree walk, replaced it with a ring-hop planner and one batched SendInput.",
    href: "https://github.com/cordialApple/Peekbar",
  },
  {
    id: "prodtel", name: "Production Telemetry", short: "Prod Telemetry", cost: 5, stars: 2, hex: [0, 4],
    disc: ["dataeng", "datasci"],
    skills: ["csharp", "mqtt", "sqlserver", "sql", "spark"],
    emblem: ["..1..", "1.1.1", ".111.", "..1..", "..1.."],
    win: "Approved scope → production ingestion",
    metric: "MQTT over TLS → SQL Server, internship",
    facts: ["production ingestion", "32.4M synthetic alerts → 868 fault events (modeling exercise)"],
    dmg: "LIVE",
    foe: "Stranded MQTT stream",
    detail: "RoyOMartin internship. C#/.NET worker on the edge system's MQTT broker, writing to SQL Server; took it through security, architecture and deployment reviews.",
    href: "https://www.linkedin.com/in/brandon-randle-link/",
  },
  {
    id: "racetel", name: "Race Telemetry", cost: 4, stars: 2, hex: [0, 5],
    disc: ["dataeng", "fullstack"],
    skills: ["python", "sql", "postgres", "fastapi", "powerbi", "docker", "pytest", "gha"],
    emblem: ["1.1.1", ".1.1.", "1.1.1", ".1.1.", "1...."],
    win: "2 cars, 2 logger formats, 1 pipeline",
    metric: "18 sessions (2023) + 26 files (2026)",
    facts: ["18 sessions, Oct 7 2023", "26 files, Jul 18 2026", "CI against pinned TimescaleDB"],
    dmg: "2→1",
    foe: "2 logger formats",
    detail: "Formula SAE: AiM logger on the 2023 combustion car, CAN exports on the 2026 electric car. One path to a TimescaleDB hypertable, a typed FastAPI, and Power BI.",
    href: "https://github.com/cordialApple/tiger-racing-telemetry-pipeline",
  },
  {
    id: "bms", name: "Battery Diagnostics", short: "BMS", cost: 3, stars: 2, hex: [1, 5],
    disc: ["datasci"],
    skills: ["python", "pandas", "jupyter"],
    emblem: [".111.", "1...1", "11111", "1...1", "11111"],
    win: "Flagged a dying cell a session early",
    metric: "Cell 43 outlier Mar 3, ~0 V Mar 11",
    facts: ["84-cell pack", "discharge limit 198 A → 100 A", "cells 31, 67 persistent outliers"],
    dmg: "CELL 43",
    foe: "Weak cell",
    detail: "84-cell Formula SAE pack. Per-cell z-scores and rank stability across sessions separated persistent outliers from noise.",
    href: "https://github.com/cordialApple/tiger-racing-bms-analysis",
  },
  {
    id: "recall", name: "Recall-Seed", cost: 4, stars: 2, hex: [0, 2],
    disc: ["ai"],
    skills: ["csharp", "mcp", "sqlite", "sql", "gha"],
    emblem: ["1...1", ".1.1.", "..1..", "..1..", ".111."],
    win: "19 MCP tools over one career vault",
    metric: "C#/.NET 10 MCP server, 2 storage backends",
    facts: ["19 tools", "Markdown + SQLite backends", "CI runs stdio protocol end to end"],
    dmg: "19",
    foe: "Thin evidence",
    detail: "MCP stdio server: retrieves and stores career evidence, checks citation ids, and seeds coding challenges into Scroll. CI drives the protocol end to end.",
    href: "https://github.com/cordialApple/Recall-Seed",
  },
  {
    id: "starfolio", name: "STARfolio", cost: 3, stars: 1, hex: [0, 1],
    disc: ["fullstack", "ai"],
    skills: ["ts", "react", "electron", "sqlite", "sql", "claude"],
    emblem: ["..1..", "11111", ".111.", ".1.1.", "1...1"],
    win: "Career notes + mock interviews",
    metric: "SQLite FTS5 + sqlite-vec search",
    facts: ["keyword + vector search", "shared vault with Recall-Seed"],
    dmg: "FTS5",
    foe: "Scattered notes",
    detail: "Local-first Electron desktop app for career notes, with a Claude-powered mock-interview assistant and keyword + vector search.",
    href: "https://github.com/cordialApple/STARfolio",
  },
  {
    id: "scroll", name: "Scroll", cost: 3, stars: 2, hex: [1, 1],
    disc: ["fullstack", "systems"],
    skills: ["ts", "react", "postgres", "yjs", "docker", "playwright", "gha"],
    emblem: ["11111", "1...1", "11111", "1...1", "11111"],
    win: "Editor + grader, tests that bite",
    metric: "86–95% mutation score on covered code",
    facts: ["20 hand-built mutants", "86–95% whole-suite mutation score"],
    dmg: "86–95%",
    foe: "Untested treap",
    detail: "Virtualized editor with a Yjs sync server and agent-facing endpoints. Relative viewport anchoring keeps edits above the fold from moving the reader. Treap checked by differential property tests.",
    href: "https://github.com/cordialApple/Scroll",
  },
  {
    id: "voba", name: "Voba", cost: 2, stars: 1, hex: [2, 1],
    disc: ["ai", "fullstack"],
    skills: ["csharp", "maui", "ollama"],
    emblem: ["11111", "1.1.1", "11111", ".1...", "1...."],
    win: "Recipes from a local LLM, no cloud call",
    metric: "Gemma 3 4B on Ollama · .NET MAUI",
    facts: ["offline", "Gemma 3 4B via Ollama"],
    dmg: "OFFLINE",
    foe: "Cloud dependency",
    detail: "Desktop app that generates budget-aware, diet- and allergy-safe recipes with a local model, entirely offline. Course project.",
    href: "https://github.com/cordialApple/Voba",
  },
];

export const BENCH = [
  {
    id: "finance", name: "Finance-Database", short: "Finance DB", cost: 1, stars: 1, hex: [3, 1],
    disc: ["dataeng"], skills: ["sql", "postgres"],
    emblem: [".111.", "1...1", ".111.", "1...1", ".111."],
    win: "Orders + members in one Postgres schema", metric: "PL/pgSQL stored functions on Supabase",
    dmg: "SCHEMA", foe: "Order spreadsheet",
    detail: "Formula SAE team finances: order processing and member management as a PostgreSQL schema with PL/pgSQL functions.",
    href: "https://github.com/cordialApple/Tiger-Racing-Finance-Database",
  },
  {
    id: "spotify", name: "Spotify Pipeline", short: "Spotify", cost: 1, stars: 1, hex: [3, 5],
    disc: ["dataeng"], skills: ["python", "gha"], look: "headphones",
    emblem: [".1.1.", "11111", "11111", ".111.", "..1.."],
    win: "Daily listening + calendar pipeline", metric: "GitHub Actions cron → daily CSVs, health-checked",
    dmg: "CRON", foe: "Silent outage",
    detail: "Fetches listening history and calendar events into daily CSVs on a schedule. Added a health check after it went dark for 34 days unnoticed.",
    href: "https://github.com/cordialApple/Spotify",
  },
  {
    id: "flood", name: "Flood Report", cost: 1, stars: 1, hex: [2, 5],
    disc: ["datasci"], skills: ["python", "pandas", "jupyter"],
    emblem: [".....", "11..1", "..11.", "11..1", "..11."],
    win: "Flood hotspots from free-text reports", metric: "regex-normalized NWS archive → pivot tables",
    dmg: "HOTSPOTS", foe: "Free-text reports",
    detail: "Street-level flood incident reports from the Iowa State NWS archive, normalized with regex and pivoted to surface hotspots for emergency planners.",
    href: "https://github.com/cordialApple/flood-report-analysis",
  },
];

export const ALL = [...UNITS, ...BENCH];
for (const u of ALL) u.traits = u.disc;
export const byId = id => ALL.find(u => u.id === id);

function traitTier(key, count) {
  let tier = "inactive";
  for (const [at, name] of TRAITS[key].tiers) if (count >= at) tier = name;
  return tier;
}

export function activeTraits(units = ALL) {
  const rank = { gold: 3, silver: 2, bronze: 1, inactive: 0 };
  return DISC_ORDER
    .map(k => { const us = units.filter(u => u.disc.includes(k)); return { key: k, ...TRAITS[k], count: us.length, tier: traitTier(k, us.length), units: us }; })
    .filter(t => t.count)
    .sort((a, b) => rank[b.tier] - rank[a.tier] || b.count - a.count);
}

export function skillCounts(units = ALL) {
  const n = {};
  for (const u of units) for (const s of u.skills) n[s] = (n[s] || 0) + 1;
  return n;
}
