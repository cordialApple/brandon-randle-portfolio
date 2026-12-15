export const ID = {
  name: "Brandon Randle",
  short: "B. RANDLE",
  role: "Data Acquisition Lead · LSU Formula SAE (Tiger Racing)",
  school: "CS + Math @ LSU · Honors College · May 2028",
  seeking: "Seeking a Summer 2027 internship",
  linkedin: "https://www.linkedin.com/in/brandon-randle-link/",
  github: "https://github.com/cordialApple",
  resume: "/resume/brandon-randle-resume.pdf",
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
    where: "RoyOMartin · SWE Intern · Jun–Aug 2026",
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
  main: { label: "Résumé", href: "/resume/brandon-randle-resume.pdf" },
  em: { label: "Résumé", href: "/resume/brandon-randle-resume-em.pdf" },
  ds: { label: "Data science résumé", href: "/resume/brandon-randle-resume-ds.pdf" },
};

export const EXPERIENCE = [
  {
    id: "bellwether", name: "BELLWETHER TECH", title: "Student Technician", org: "Bellwether Technology",
    dates: "PRE-LSU", from: 0, to: 0.7, color: "#a8a8a8", linkedin: true,
    lines: ["IT support for 20+ teachers and 1,800+ devices across 13 schools."],
  },
  {
    id: "stcharles", name: "ST. CHARLES PARISH", title: "Emergency Management Intern", org: "St. Charles Parish Homeland Security",
    dates: "MAY–JUL 25", from: 1, to: 1.7, color: "#3888a8", resume: "em",
    lines: [
      "Cleaned 24 years of free-text flood call transcriptions with a regex Python ETL pipeline to rank street-level flood hotspots.",
      "Ranked the most-reported streets for the director ahead of a $3M East Bank Waterworks project.",
    ],
  },
  {
    id: "journal", name: "AI JOURNAL CLUB", title: "Contributor", org: "LSU AI Journal Club",
    dates: "SEP 25–NOW", from: 2, to: "now", color: "#bcbcbc", resume: "ds",
    lines: [
      "Evaluated numerical baselines and sampling strategies for PINN solvers in astrophysics and nuclear physics.",
      "Only undergraduate on an Oracle-MNIST classifier with doctoral researchers: test accuracy 80.0% → 90.87%.",
      "Led a Julia tutorial for 5 doctoral faculty: DeepONet learning the integration operator.",
    ],
  },
  {
    id: "coe", name: "LSU ENGINEERING", title: "Junior Data Engineer", org: "LSU College of Engineering",
    dates: "NOV 25–NOW", from: 3, to: "now", color: "#58a8f8", resume: "main",
    lines: [
      "Reconciled 200k+ legacy mainframe and Workday student records across 20 semesters into a SQL Server Kimball star-schema warehouse.",
      "Hardened the pipeline with idempotent loads and out-of-transaction audit logging.",
    ],
  },
  {
    id: "fsae", name: "FSAE DATA ACQ", title: "Data Acquisition Lead", org: "LSU Formula SAE",
    dates: "DEC 25–NOW", from: 4, to: "now", color: "#f85808", resume: "main",
    lines: [
      "Dockerized FastAPI + TimescaleDB + Power BI telemetry pipeline showing high-RPM oil starvation, cooling limits and dead sensor channels.",
      "Led an 8-person Agile team on the member-portal PostgreSQL backend, with Row-Level Security deployed through GitHub Actions migrations.",
    ],
  },
  {
    id: "research", name: "LSU RESEARCH", title: "Undergraduate Researcher", org: "LSU College of Engineering",
    dates: "JAN 26–NOW", from: 5, to: "now", color: "#68d838", resume: "main",
    lines: [
      "Python Tree-sitter harness scoring API-edit adoption across 3 code LLMs and 30 task variants, Pass@1/3/5 over 150 generations.",
      "Found a 36-point gap between functional correctness and strict API-edit adoption in a Code Llama run (48% vs 12%).",
    ],
  },
  {
    id: "royomartin", name: "ROYOMARTIN", title: "Software Engineering Intern", org: "RoyOMartin",
    dates: "JUN–AUG 26", from: 6, to: 7.6, color: "#f8b800", resume: "main",
    lines: [
      "C#/.NET MQTTnet worker (Linux systemd) streaming inspection alerts over TLS into SQL Server to price production downtime; 32.4M synthetic alerts → 868 fault events in PySpark.",
      "C#/.NET MCP server cut average ticket resolution time 18%; Entra-bound upload endpoint passes URLs, not image bytes, into model context.",
    ],
  },
  {
    id: "bcbs", name: "BLUE CROSS", title: "Incoming Data Science Intern", org: "Blue Cross Blue Shield",
    dates: "SPRING 27", from: 9, to: 9.8, color: "#4428bc", resume: "main", future: true,
    lines: ["Will build predictive models under PII-protection compliance."],
  },
];

export const TIMELINE = [
  { date: "BEFORE LSU", short: "PRE", title: "Bellwether Technology: Student Technician", text: "IT support for 20+ teachers and 1,800+ devices across 13 schools.", exp: "bellwether" },
  { date: "MAY 2025", short: "MAY 25", title: "St. Charles Parish Homeland Security", text: "Emergency management intern: 24 years of flood reports turned into a street-level hotspot ranking.", exp: "stcharles" },
  { date: "SEP 2025", short: "SEP 25", title: "LSU AI Journal Club", text: "PINN solver baselines, an Oracle-MNIST classifier at 90.87%, a Julia DeepONet tutorial for doctoral faculty.", exp: "journal" },
  { date: "NOV 2025", short: "NOV 25", title: "Junior Data Engineer, LSU Engineering", text: "200k+ student records, 20 semesters, one SQL Server star schema.", exp: "coe" },
  { date: "DEC 2025", short: "DEC 25", title: "Data Acquisition Lead, Formula SAE", text: "Battery analysis and telemetry pipeline for the powertrain leads.", exp: "fsae", sector: 0 },
  { date: "JAN 2026", short: "JAN 26", title: "Undergraduate Researcher", text: "Measuring how code LLMs adopt API edits, not just whether tests pass.", exp: "research" },
  { date: "JUN 2026", short: "JUN 26", title: "RoyOMartin: Software Engineering Intern", text: "MQTT → SQL Server downtime feed, an MCP server for tickets, 32.4M synthetic alerts → 868 fault events.", exp: "royomartin", sector: 4 },
  { date: "JUL 2026", short: "JUL 26", title: "AWS Solutions Architect – Associate", text: "Certified, July 2026." },
  { date: "DEC 2026", short: "NOW", title: "Now", text: "Four roles running in parallel: data engineering, FSAE data acquisition, research, journal club." },
  { date: "SPRING 2027", short: "SPR 27", title: "Blue Cross Blue Shield: Data Science Intern", text: "Incoming. Predictive models under PII-protection compliance.", exp: "bcbs" },
  { date: "SUMMER 2027", short: "SUM 27", title: "Next session: your team", text: "Looking for a Summer 2027 internship in data science, data engineering or backend.", cta: true },
];
