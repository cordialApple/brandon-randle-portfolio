export const ID = {
  name: "Brandon Randle",
  short: "B. RANDLE",
  role: "Data Acquisition Lead · LSU Formula SAE (Tiger Racing)",
  school: "CS + Math @ LSU · Honors College · May 2028",
  seeking: "Seeking a Summer 2027 internship",
  linkedin: "https://www.linkedin.com/in/brandon-randle-link/",
  github: "https://github.com/cordialApple",
  resume: "/resume.pdf",
  email: "brandon.randle1@lsu.edu",
};

export const THESIS =
  "Building end-to-end from raw data to actionable analysis, profiling down to the metal for better perf, and building on top of platforms: I solve pain points.";

export const DISCIPLINES = [
  { id: "systems", label: "Systems optimization", game: "CHECKMATE" },
  { id: "prescriptive", label: "Prescriptive analytics", game: "GRAND PRIX 68" },
  { id: "ai", label: "AI-integrated workflows", game: "HEX TACTICS" },
];

const TELEMETRY_REPO = "https://github.com/cordialApple/tiger-racing-telemetry-pipeline";
const BMS_REPO = "https://github.com/cordialApple/tiger-racing-bms-analysis";

export const SECTORS = [
  {
    code: "S1",
    name: "INGEST",
    title: "Race Telemetry Pipeline",
    where: "Tiger Racing · Formula SAE",
    metric: "2 cars → 1 pipeline",
    lines: [
      "2023 combustion car logged on AiM; 2026 electric car exported over CAN. Different channels, one path in.",
      "18 sessions from Oct 7, 2023 and 26 files from the Jul 18, 2026 drive day.",
      "Content hashes make reruns safe. A malformed file fails alone; the rest still load.",
    ],
    stack: "Python · TimescaleDB · FastAPI · Power BI · GitHub Actions",
    link: { label: "Source code", href: TELEMETRY_REPO },
  },
  {
    code: "S2",
    name: "VALIDATE",
    title: "Trust the data first",
    where: "Tiger Racing · Formula SAE",
    metric: "Pack_SOC = temperature",
    lines: [
      "A 2026 channel labeled Pack_SOC turned out to hold temperature. Validation caught it before any dashboard read it as charge.",
      "CI diffs fresh data profiles (channels, sample spacing, extremes) against committed baselines.",
      "A preflight assertion stops database tests from silently skipping.",
    ],
    stack: "pytest · pinned TimescaleDB in CI · data profiles",
    link: { label: "Tests & CI", href: `${TELEMETRY_REPO}/actions/workflows/tests.yml` },
  },
  {
    code: "S3",
    name: "DIAGNOSE",
    title: "Battery Diagnostics",
    where: "84-cell FSAE pack · March 2026 logs",
    metric: "198 A → 100 A",
    lines: [
      "Cell 43 was a high-side outlier on Mar 3, one session before it fell to ≈0 V on Mar 11.",
      "Cells 31 and 67 were persistent outliers tied to the P0A80 weak-cell fault. Recorded discharge-current limit fell from 198 A to 100 A.",
      "Per-cell z-scores, rank stability, loaded-voltage residuals. Findings from recorded logs, not a deployed model.",
    ],
    stack: "Python · pandas · NumPy · Jupyter",
    link: { label: "Source & notebooks", href: BMS_REPO },
  },
  {
    code: "S4",
    name: "SERVE",
    title: "From warehouse to pit wall",
    where: "Tiger Racing · Formula SAE",
    metric: "1 serving contract",
    lines: [
      "TimescaleDB hypertable + 1 Hz aggregate → typed FastAPI → Power BI, with contract tests on every column.",
      "Surfaced oil-pressure dips under cornering, cooling limits and dead channels (2023); low coolant flow and inverter overcurrent trips (2026).",
      "Team portal backend: PostgreSQL, row-level security, 10+ tables, automated migrations.",
    ],
    stack: "TimescaleDB · FastAPI · Power BI · PostgreSQL",
    link: { label: "Findings & dashboards", href: `${TELEMETRY_REPO}/tree/main/reports` },
  },
  {
    code: "S5",
    name: "PRODUCTION",
    title: "Production Telemetry",
    where: "RoyOMartin · IS Intern · Jun–Aug 2026",
    metric: "SOW → production",
    lines: [
      "C#/.NET worker on the edge system's MQTT broker over TLS, writing to SQL Server. Cut a planned third-party broker layer.",
      "Drove it from approved statement of work through security, architecture and deployment reviews.",
      "Gaps-and-islands turned 32.4M synthetic alerts into 868 fault events (synthetic workload, PySpark).",
    ],
    stack: "C#/.NET · MQTTnet · SQL Server · Databricks · PySpark",
    link: { label: "Experience on résumé", href: ID.resume },
  },
];

export const RESUMES = {
  ds: { label: "Data science résumé", href: "/resume.pdf" },
};

export const EXPERIENCE = [
  {
    id: "stcharles", name: "ST. CHARLES HS", title: "Emergency Management Intern", org: "St. Charles Parish Homeland Security",
    dates: "MAY–JUL 25", from: 0, to: 0.7, color: "#3888a8", resume: "ds",
    lines: [
      "Cleaned 24 years of free-text flood call transcriptions with a regex Python ETL pipeline to rank street-level flood hotspots.",
      "Presented the most-reported streets (pivot tables, heatmaps) to the director to inform a $3M East Bank Waterworks project.",
    ],
  },
  {
    id: "journal", name: "AI JOURNAL CLUB", title: "Contributor", org: "LSU AI Journal Club",
    dates: "SEP 25–NOW", from: 1, to: "now", color: "#bcbcbc", resume: "ds",
    lines: [
      "Evaluated numerical baselines and sampling strategies for PINN differential-equation solvers.",
      "Taught a Julia tutorial to 5 doctoral faculty: DeepONet learning the integration operator.",
    ],
  },
  {
    id: "coe", name: "LSU ENGINEERING", title: "Junior Data Engineer", org: "LSU College of Engineering",
    dates: "NOV 25–NOW", from: 2, to: "now", color: "#58a8f8", resume: "ds",
    lines: [
      "Reconciled 200k+ mainframe and Workday student records across 20 semesters into a SQL Server star-schema warehouse.",
      "Stored procedures, documented so staff refresh the analysis without an engineer.",
    ],
  },
  {
    id: "fsae", name: "FSAE DATA ACQ", title: "Data Acquisition Lead", org: "TigerRacing Formula SAE",
    dates: "DEC 25–NOW", from: 3, to: "now", color: "#f85808", resume: "ds",
    lines: [
      "Flagged cell 43 of an 84-cell accumulator as a 6.9σ cross-session outlier 8 days before it collapsed to ~0 V.",
      "Dockerized TimescaleDB + FastAPI + Power BI telemetry pipeline; led an 8-person team on the member-portal PostgreSQL backend.",
    ],
  },
  {
    id: "research", name: "LSU RESEARCH", title: "Undergraduate Researcher", org: "LSU College of Engineering",
    dates: "JAN 26–NOW", from: 4, to: "now", color: "#68d838", resume: "ds",
    lines: [
      "Python Tree-sitter harness scoring API-edit adoption across 3 code LLMs and 30 task variants.",
      "Found 48% functional correctness but only 12% strict API-edit adoption in a 150-generation Code Llama run.",
    ],
  },
  {
    id: "royomartin", name: "ROYOMARTIN", title: "Information Systems Intern", org: "RoyOMartin",
    dates: "JUN–AUG 26", from: 5, to: 6.6, color: "#f8b800", resume: "ds",
    lines: [
      "Streamed IBM Maximo Visual Inspection alerts over TLS into SQL Server via a C#/.NET MQTTnet worker; 32.4M alerts → 868 fault events in PySpark.",
      "Cut average ticket resolution time 18% with a C#/.NET MCP server exposing ticket APIs as agent tools.",
    ],
  },
  {
    id: "lablue", name: "LOUISIANA BLUE", title: "Incoming Data Science Intern", org: "Louisiana Blue (BCBS)",
    dates: "SPRING 27", from: 8, to: 8.8, color: "#4428bc", resume: "ds", future: true,
    lines: ["Will build predictive models under PII-protection compliance."],
  },
];

export const TIMELINE = [
  { date: "MAY 2025", short: "MAY 25", title: "St. Charles Parish Homeland Security", text: "Emergency management intern: 24 years of flood reports turned into a street-level hotspot ranking.", exp: "stcharles" },
  { date: "SEP 2025", short: "SEP 25", title: "LSU AI Journal Club", text: "PINN solver baselines; a Julia DeepONet tutorial for doctoral faculty.", exp: "journal" },
  { date: "NOV 2025", short: "NOV 25", title: "Junior Data Engineer, LSU Engineering", text: "200k+ student records, 20 semesters, one SQL Server star schema.", exp: "coe" },
  { date: "DEC 2025", short: "DEC 25", title: "Data Acquisition Lead, Formula SAE", text: "Battery analysis and telemetry pipeline for the powertrain leads.", exp: "fsae", sector: 0 },
  { date: "JAN 2026", short: "JAN 26", title: "Undergraduate Researcher", text: "Measuring how code LLMs adopt API edits, not just whether tests pass.", exp: "research" },
  { date: "JUN 2026", short: "JUN 26", title: "RoyOMartin: Information Systems Intern", text: "MQTT → SQL Server downtime feed and an MCP server for tickets.", exp: "royomartin", sector: 4 },
  { date: "JUL 2026", short: "JUL 26", title: "AWS Solutions Architect – Associate", text: "Certified, July 2026." },
  { date: "DEC 2026", short: "NOW", title: "Now", text: "Four roles running in parallel: data engineering, FSAE data acquisition, research, journal club." },
  { date: "SPRING 2027", short: "SPR 27", title: "Louisiana Blue: Data Science Intern", text: "Incoming. Predictive models under PII-protection compliance.", exp: "lablue" },
  { date: "SUMMER 2027", short: "SUM 27", title: "Next session: your team", text: "Looking for a Summer 2027 internship in data science, data engineering or backend.", cta: true },
];
