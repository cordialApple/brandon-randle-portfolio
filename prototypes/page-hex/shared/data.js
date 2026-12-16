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
    resume: "/resume/brandon-randle-resume.pdf",
    contact: "mailto:brandon.randle1@lsu.edu",
  },
};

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
    blurb: "MCP servers, RAG pipelines and local Ollama models. The model writes; the code checks its sources.",
    icon: ["..1..", "1.1.1", ".111.", "1.1.1", "..1.."],
  },
};
export const TRAITS = DISCIPLINES;
export const DISC_ORDER = ["fullstack", "dataeng", "datasci", "systems", "ai"];

export const SKILL_GROUPS = [
  ["LANGUAGES", { python: "Python", sql: "SQL", csharp: "C# / .NET", ts: "TypeScript", cpp: "C++" }],
  ["FRONT END", { react: "React", electron: "Electron" }],
  ["BACK END · DATA", { fastapi: "FastAPI", aspnet: "ASP.NET Core", postgres: "PostgreSQL", sqlite: "SQLite", sqlserver: "SQL Server", mongodb: "MongoDB", mqtt: "MQTT", yjs: "Yjs + WebSockets" }],
  ["ANALYSIS", { pandas: "pandas", jupyter: "Jupyter", spark: "PySpark", powerbi: "Power BI" }],
  ["AI", { mcp: "MCP", rag: "RAG", ollama: "Ollama" }],
  ["CLOUD · SYSTEMS", { aws: "AWS", terraform: "Terraform", docker: "Docker", gha: "GitHub Actions", win32: "Win32 / ETW", pytest: "pytest", playwright: "Playwright" }],
];
export const SKILLS = Object.assign({}, ...SKILL_GROUPS.map(([, s]) => s));

export const UNITS = [
  {
    id: "peekbar", name: "Peekbar", cost: 4, stars: 3, hex: [3, 3],
    disc: ["systems"],
    skills: ["cpp", "win32"],
    emblem: ["..1..", ".11..", "11111", "..11.", "..1.."],
    win: "Tab activation 539 → 95 ms",
    metric: "5.7× faster across 66 trials, ETW-traced",
    facts: ["539 → 95 ms median", "injection 137 → 20 ms", "24-tab window, 66 clicks, 0 failures"],
    dmg: "5.7×",
    foe: "UIA tree walk",
    detail: "Native Windows tool that keeps minimized browser tabs in the taskbar gap. Traced the lag to a UI Automation tree walk, replaced it with a ring-hop planner and one batched SendInput.",
    case: "peekbar",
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
    case: "production-telemetry",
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
    case: "telemetry",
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
    case: "bms",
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
    case: "interview",
    href: "https://github.com/cordialApple/Recall-Seed",
  },
  {
    id: "starfolio", name: "STARfolio", cost: 3, stars: 1, hex: [0, 1],
    disc: ["fullstack", "ai"],
    skills: ["ts", "react", "electron", "python", "sqlite", "rag", "aws", "terraform"],
    emblem: ["..1..", "11111", ".111.", ".1.1.", "1...1"],
    win: "Voice mock interviews on temporary GPUs",
    metric: "Terraform EC2 GPUs, auto-terminated by EventBridge + Lambda",
    facts: ["speech recognition + MoshiRAG on EC2", "CloudWatch + 250 ms nvidia-smi sampling", "interview data stays local"],
    dmg: "GPU",
    foe: "Idle GPU bill",
    detail: "Voice mock-interview app that offloads streaming speech recognition and MoshiRAG inference to temporary EC2 GPUs; GPU memory profiled with CloudWatch, nvidia-smi and PyTorch peak-memory tracking.",
    case: "interview",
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
    case: "interview",
    href: "https://github.com/cordialApple/Scroll",
  },
  {
    id: "voba", name: "Voba", cost: 2, stars: 1, hex: [2, 1],
    disc: ["fullstack", "ai"],
    skills: ["csharp", "aspnet", "mongodb", "ollama"],
    emblem: ["11111", "1.1.1", "11111", ".1...", "1...."],
    win: "User-scoped recipe API on a local LLM",
    metric: "ASP.NET Core + JWT + MongoDB · local Gemma",
    facts: ["JWT-authenticated MongoDB REST APIs", "conditional writes block synthetic overwrites", "local Gemma inference"],
    dmg: "JWT",
    foe: "Cross-user reads",
    detail: "Owned the ASP.NET Core backend for an AI recipe app on local Gemma inference: user-scoped storage behind JWT-authenticated MongoDB REST APIs, with conditional writes so synthetic data never overwrites API-sourced recipes.",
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
];

const CASE_ORIGIN = import.meta.env.DEV && location.port !== "4321" ? `http://${location.hostname}:4321` : "";
export const caseUrl = (u) => (u.case ? `${CASE_ORIGIN}/work/${u.case}` : u.href);

export const ALL = [...UNITS, ...BENCH];
for (const u of ALL) u.traits = u.disc;
for (const k of DISC_ORDER) {
  const count = ALL.filter(u => u.disc.includes(k)).length;
  DISCIPLINES[k].tiers = [[count - 2, "bronze"], [count - 1, "silver"], [count, "gold"]].filter(([at]) => at > 0);
}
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
