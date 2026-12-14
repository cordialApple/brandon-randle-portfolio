# Content gap audit: current Astro site vs. arcade prototype

Audit date: 2026-12-14. Scope and sources:

- **Current site (baseline):** `src/`, `public/`, live at brandon-randle-portfolio.pages.dev (home page fetched; it matches the repo: same title, "Open for Summer 2027", three links to `/Brandon_Randle_SWE.docx`).
- **New site (in scope only):** `prototypes/arcade/` (intro), `prototypes/page-racing/1-attract.*` + `3-telemetry.*` + `shared/`, `prototypes/page-hex/c-traits.html` + `shared/`, `prototypes/chess-layouts/8-album-scroll.html` + `shared/`.
- **Ground truth:** `Downloads/Brandon_Randle_DS_Citadel.docx` (called "DS résumé" below), plus the public repo list at github.com/cordialApple (22 public repos, read through the GitHub API today).

Paths below are relative to the repo root unless they start with `prototypes/`. "Racing" = GRAND PRIX 68, "Tactics" = FULL STACK TACTICS, "Chess" = CHECKMATE.

Not verified: nothing was run in a browser. All claims about behaviour (timings, focus, mobile layout) are read from source. Timings are the coded durations and exclude load time and human reaction time.

---

## 0. The ten findings that matter most

1. **Every résumé link on the new site opens a stale, wrong résumé.** All four new surfaces point at `/resume.pdf` (`prototypes/arcade/src/main.ts:178`, `page-racing/shared/data.js:9,99`, `page-hex/shared/data.js:12`, `chess-layouts/shared/identity.js:13`). `public/resume.pdf` is the July 2026 export (last content change 2026-09-05). It says CS "Expected May 2027", RoyOMartin "June 2026 - Present", Homeland Security "May 2025 - August 2025", Junior Data Engineer and Researcher ending June 2026, and has no Louisiana Blue, no AI Journal Club, no GPA, no battery-analysis bullet. The racing data file labels it "Data science résumé" (`data.js:99`). It is not the DS résumé.
2. **The five written case studies have no home in the new site.** Problem / method / decisions / verification / limits prose from `src/content/cases/*.md` is reduced to 2-3 line cards. Every "Case study ↗" button in Tactics and Chess goes to a GitHub repo root (`c-traits.html:159,254`, `8-album-scroll.html:137,141,145,149`), and for Production Telemetry it goes to the LinkedIn profile (`page-hex/shared/data.js:85`).
3. **All evidence images and both system diagrams are gone.** `telemetry.png`, `telemetry-findings.png`, `bms-heatmap.png`, `peekbar-dash.png` and the two `SystemDiagram` figures are not referenced anywhere in the new pages. Chess replaces the real BMS heatmap with a decorative bar chart whose bar heights come from `46 + ((i*37) % 23)` (`8-album-scroll.html:116`), labelled "84 cells · per-cell z-score".
4. **Two Tactics project links are dead.** `github.com/cordialApple/Spotify` and `github.com/cordialApple/flood-report-analysis` both return 404 today and are not in the public repo list (`page-hex/shared/data.js:184,193`).
5. **The first screen carries no professional content.** Before the first click the arcade shows "RANDLE ARCADE / INSERT COIN / CLICK ANYWHERE TO BEGIN" on a canvas. No full name, role, availability, headshot, or link exists in the DOM (`arcade/index.html:16-20`, `main.ts:96-102`). The current home page has all of those above the fold (`src/pages/index.astro:14-23`, `Nav.astro:7-11`).
6. **SEO and share previews go to zero.** Page titles are prototype labels ("Arcade intro — prototype", "08 · move list, album flip", "FULL STACK TACTICS · C · Disciplines drive the board"); none contains "Brandon Randle". No description, canonical, Open Graph, Twitter card, favicon link, or sitemap on any new page. All content is injected by JavaScript inside iframes that load only after a user action.
7. **The "synthetic" qualifier is dropped in one place.** Racing's RoyOMartin experience line says "32.4M alerts → 868 fault events in PySpark" (`page-racing/shared/data.js:147`). The current case study, the DS résumé, and the same file's sector card (`data.js:91`) all say the alerts are synthetic.
8. **Chess, the "professional overview", omits four of seven résumé roles and all credentials.** No Junior Data Engineer, Undergraduate Researcher, AI Journal Club, AWS certification, or GPA. It claims four experience areas "each backed by a project further down the list" (`8-album-scroll.html:127`); the ML engineering tile has no project in that list.
9. **"St. Charles HS" reads as a high school.** Used in Chess (`8-album-scroll.html:129`) and as the racing chart lane name (`page-racing/shared/data.js:104`). The Chess move line says only "Homeland Security" (`:128`), which reads as the federal department.
10. **Contact details shrink.** Phone, Baton Rouge location, degree concentrations, and the email-as-visible-text on every page are lost. GPA 3.83 and coursework from the DS résumé appear nowhere. The AWS certification appears only on the racing dash, three levels deep.

---

## 1. Inventory: current-site content → new-site location

Status key: **KEPT**, **DEGRADED** (present but shorter, deeper, or less accessible), **MISSING**, **CONTRADICTED**, **NEW-ONLY** (not on current site).

### 1.1 Identity, positioning, navigation

| Current item | Current location | New-site location | Status |
|---|---|---|---|
| Name "Brandon Randle" in persistent header, links home | `Nav.astro:6` | Arcade: "Brandon Randle" pill, only after the 2.2 s glide (`main.ts:101,189-192`). Racing id bar "BRANDON RANDLE" (`page-racing/shared/hud.js:11`). Tactics plate (`page-hex/shared/hud.js:14`). Chess plate (`identity.js:23`). | DEGRADED on landing; KEPT inside games |
| Eyebrow "Data Engineering / Backend Systems" | `index.astro:14` | Chess sub-line "CS + Math · data engineering / backend systems" (`identity.js:24`), hidden at ≤760 px (`chess.css:119`). Not in Racing, Tactics, or Arcade. | DEGRADED |
| H1 "From noise to signal." | `index.astro:15` | Chess first card: "I turn noise into signal." (`8-album-scroll.html:124`). Not elsewhere. | DEGRADED (one page, small text) |
| Hero description "I'm Brandon. I build the pipelines that make data useful, and the systems that keep it moving." | `index.astro:16` | Replaced by THESIS "Building end-to-end from raw data to actionable analysis, profiling down to the metal…" in Racing grid card, results, and dash (`page-racing/shared/data.js:13-14`, `1-attract.js:67,101`, `3-telemetry.js:13`). Tactics and Chess have no thesis. | DEGRADED (Racing only) |
| CTAs "Explore my work", "Let's connect" | `index.astro:17` | No equivalent; game covers act as the CTA. | MISSING |
| Location "CS + Mathematics @ LSU / Baton Rouge, LA" | `index.astro:18`, `contact.astro:7` | "CS + Math @ LSU" on all three game bars. "Baton Rouge" appears nowhere. | DEGRADED (location MISSING) |
| Headshot with descriptive alt text and caption "Brandon Randle / LSU Formula SAE" | `index.astro:21-22,42`, `contact.astro:7` | Tactics plate portrait, `alt=""` (`page-hex/shared/hud.js:13`). Chess plate and "who" card, `alt=""` (`identity.js:21`, `8-album-scroll.html:123`). Racing: none. Arcade: none. | DEGRADED (alt text lost, absent on 2 of 4 surfaces) |
| Context strip: RoyOMartin / Production Systems; LSU Formula SAE / Race Telemetry; CS + Mathematics / LSU | `index.astro:25-30` | No single equivalent. Role line "Data Acquisition Lead · LSU Formula SAE (Tiger Racing)" in Racing grid (`data.js:4`). | DEGRADED |
| "Open for Summer 2027" status in header on every page | `Nav.astro:7`, `contact.astro:6` | Racing "Summer 2027 internship" (`hud.js:12`, hidden ≤1100 px per `hud.css:74`). Tactics "open: Summer 2027" (`hud.js:14`). Chess "open · summer 2027" (`identity.js:23`). Arcade: none. | KEPT in games; MISSING on landing |
| Target roles "Data engineering, data-platform software, and backend SWE" | `contact.astro:4,6` | Racing CTA: "data science, data engineering or backend" (`data.js:168`). Chess: "SWE, data engineering, data science or ML roles" (`:133`). Chess bar: "data engineering / backend systems". Tactics: none. | CONTRADICTED (three different role sets, see §3) |
| About strip "Curiosity, with a debugger." + bio paragraph | `index.astro:41-45` | None. | MISSING |
| Contact "Background" block: "From signals to systems… Building reliable paths from raw data to useful decisions." | `contact.astro:10` | None. | MISSING |
| Footer CTA "Have something worth building? Let's make it work." + "Get in touch" mailto | `Footer.astro:2` | Racing results CTA row (`1-attract.js:107-113`), Tactics "Battle won" card (`c-traits.html:266`), Chess "Your move" card (`:152`). | KEPT (end-of-game only) |
| Main nav: Work, Contact, Résumé, with `aria-current` | `Nav.astro:8-12` | No site nav. No link between games; you must return to the arcade. | MISSING |
| Deep-linkable routes `/work/<slug>/`, `/contact/` | `src/pages/` | The arcade never changes the URL; games are iframes (`main.ts:157-168`). No shareable link to a project. | MISSING |

### 1.2 Links, contact, résumé

| Current item | Current location | New-site location | Status |
|---|---|---|---|
| Résumé, one click from every page | `Nav.astro:11`, `Footer.astro:3`, `Experience.astro:2`, `contact.astro:6` → `/Brandon_Randle_SWE.docx` | `/resume.pdf` from arcade CRT box / R key (`main.ts:178-182,273`), all three game bars, Racing grid + S5 + results, Tactics win card, Chess cards. | KEPT in reach, **CONTRADICTED in content** (stale PDF, see §3.1) |
| LinkedIn | `Footer.astro:3`, `contact.astro:6`, production case link | All three game bars; Racing grid/results; Tactics win card; Chess cards. Not on arcade. | KEPT (one level deeper) |
| GitHub profile | `Footer.astro:3`, `contact.astro:6` | All three game bars; Racing results; Chess last card. | KEPT |
| Email as visible text `brandon.randle1@lsu.edu` | `contact.astro:6`, mailto in footer and every case page end (`[slug].astro:24`) | mailto behind a "Contact" label on all three bars. Visible address only in Racing results and the dash CTA (`1-attract.js:111`, `3-telemetry.js:40`). | DEGRADED |
| Phone (985) 343-8406 `tel:` link | `contact.astro:10` | None. | MISSING |
| "Talk through this project" mailto at the end of each case | `[slug].astro:24` | None. | MISSING |

### 1.3 Education and certification

| Current item | Current location | New-site location | Status |
|---|---|---|---|
| Louisiana State University, Roger Hadfield Honors College | `contact.astro:11` | "Honors College" in Racing grid (`data.js:5`) and Chess who card (`:123`). Tactics: "CS + Math @ LSU" only. | DEGRADED |
| B.S. Computer Science, Data Science & Analytics, expected May 2028 | `contact.astro:11` | "CS + Math… May 2028" (Racing `data.js:5`; Chess "class of May 2028"). Concentration not stated anywhere. | DEGRADED |
| B.S. Mathematics, Computational Mathematics, expected May 2028 | `contact.astro:11` | Same as above; concentration not stated. | DEGRADED |
| AWS Certified Solutions Architect – Associate, Jul 2026 | `contact.astro:11` | Only as timeline event 7 of 10 on the racing dash (`data.js:165`), reached by clicking the mini chart on the racing page. Absent from Chess and Tactics. | DEGRADED (buried) |

### 1.4 Experience section (home page)

| Current item | Current location | New-site location | Status |
|---|---|---|---|
| RoyOMartin, Information Systems Intern, Jun–Aug 2026: MQTT ingestion from IBM Maximo Visual Inspection to SQL Server, C#/.NET services, deployment reviews, downtime modelling. Link to case study. | `Experience.astro:4` | Racing S5 card (`data.js:82-95`), racing dash role (`data.js:143-150`), Tactics "Production Telemetry" unit (`page-hex/shared/data.js:74-86`), Chess org row "industrial AI integrations · 2026" (`:129`). | KEPT in Racing/Tactics; DEGRADED in Chess; case-study link MISSING |
| LSU College of Engineering, Junior Data Engineer, **Nov 2025 — Jun 2026**: SQL Server ELT from mainframe records into a Kimball warehouse, T-SQL dedup for course-planning and advising dashboards. | `Experience.astro:5` | Racing dash only (`data.js:119-126`), dated "NOV 25–NOW". | DEGRADED (dash only). Date differs: the new date matches the DS résumé; the current site's end date is the stale one. |
| LSU Formula SAE, Data Acquisition Lead, Dec 2025 — present: telemetry pipelines, PostgreSQL portal backend, row-level security, 10+ tables, automated migrations. | `Experience.astro:6` | Racing S4 third line (`data.js:77`), racing dash role (`data.js:127-134`), role line in Racing grid. Chess fact bullet (`:124`). Tactics never states the title (`ME.role` at `page-hex/shared/data.js:6` is not rendered by `hud.js` or `c-traits.html`). | KEPT in Racing; DEGRADED elsewhere |
| "Full Experience (DOCX)" link | `Experience.astro:2` | "Experience on résumé ↗" per role on the dash (`3-telemetry.js:41`). | KEPT, pointing at the stale PDF |

### 1.5 Case study: Production Telemetry (`src/content/cases/production-telemetry.md`)

| Fact / element | New-site location | Status |
|---|---|---|
| Summary, outcome "Approved scope → production ingestion" (`:6-7`) | Racing S5 metric "SOW → production" (`data.js:87`); Tactics win text (`page-hex data.js:79`) | KEPT |
| Stack C#/.NET · MQTTnet · SQL Server · Databricks · PySpark (`:8`) | Racing S5 stack (`data.js:93`). Tactics skill chips omit MQTTnet and Databricks (`page-hex data.js:77`). | KEPT in Racing |
| Role: built ingestion and downtime modelling; coordinated security, architecture, deployment reviews (`:9`) | Racing S5 line 2; Tactics detail | KEPT |
| Status "Production ingestion · Internship work" (`:10`) | Tactics damage label "LIVE" | DEGRADED |
| Production data-flow diagram, four steps, caption "no intermediate third-party broker" (`SystemDiagram.astro:5-14`) | None. Text only: "Cut a planned third-party broker layer." (`data.js:89`) | MISSING (diagram) |
| Purpose: analyse downtime "and its dollar cost" (`:18`) | Not in Racing S5 or Tactics. Dash timeline says "downtime feed" (`data.js:164`). | MISSING |
| TLS, retry/reconnect handling, parameterized SQL writes (`:22`) | TLS only. | DEGRADED |
| Window functions + gaps-and-islands resessionization (`:28`) | "Gaps-and-islands" in Racing S5; absent in Tactics. | DEGRADED |
| 32.4M synthetic alerts → 868 fault events, with "not production traffic or customer impact" (`:30`) | Racing S5 "(synthetic workload, PySpark)"; Tactics "(modeling exercise)". Racing dash line drops "synthetic" (`data.js:147`). | CONTRADICTED in one place |
| Scope disclaimers: employer source not published; throughput and cost savings not claimed (`:34`) | None. | MISSING |
| Link "Experience on LinkedIn" (`:13-14`) | Tactics "Case study ↗" → LinkedIn; Racing "Experience on résumé" → stale PDF | DEGRADED (mislabelled) |

### 1.6 Case study: Peekbar (`peekbar.md`)

| Fact / element | New-site location | Status |
|---|---|---|
| 539 ms → 95 ms median, 5.7× (`:7,35`) | Tactics unit (`page-hex data.js:66-69`); Chess card (`:142-144`) | KEPT |
| Injection step ~137 → 20 ms (`:35`) | Tactics facts; Chess facts | KEPT (hidden on Chess mobile, `8-album-scroll.html:89`) |
| 24-tab window, 66 clicks, zero failures (`:14,39`) | Tactics facts; Chess facts | KEPT |
| UI Automation tree walk as the bottleneck; ring-hop planner; one batched `SendInput` (`:29-33`) | Tactics detail (`data.js:71`); Chess one-liner | KEPT in Tactics |
| Separate ETW profiler and dashboard built to find it (`:29`) | "ETW-traced" only | DEGRADED |
| "UI Automation still supplies tab information elsewhere" (`:33`) | None | MISSING |
| Measurement-scope caveat: "not a universal latency guarantee" (`:39`) | None | MISSING |
| Evidence image `peekbar-dash.png` with alt and caption (`:11-14`) | Chess draws its own two-bar SVG (`:117`) | MISSING (real evidence) |
| Links: Source & Demo, Performance Evidence (`docs/dashboard`), Windows Release (`:15-21`) | Repo root only | DEGRADED (2 of 3 links MISSING) |
| Status "Working Windows 11 release" (`:10`) | None | MISSING |
| Stack label C++23 · Win32 · UI Automation · ETW (`:8`) | Tactics chips "C++", "Win32 / ETW"; Chess chips "C++23, Win32, ETW" | KEPT |
| Presence on the experience page | Racing has no Peekbar content at all | n/a |

### 1.7 Case study: Battery Diagnostics (`bms.md`)

| Fact / element | New-site location | Status |
|---|---|---|
| 84-cell pack; persistent anomalies vs session noise (`:6`) | Racing S3 (`data.js:55-67`); Tactics unit; Chess card | KEPT |
| Method: per-cell z-scores, rank stability, loaded-voltage residuals (`:25`) | Racing S3 line 3 lists all three. Tactics and Chess omit residuals. | KEPT in Racing |
| March 11 fault session excluded from trend metrics, and why (`:14,25`) | None | MISSING |
| Cell 43 high-side outlier Mar 3, ~0 V Mar 11 (`:29`) | All three pages | KEPT |
| Cells 31 and 67, P0A80 weak-cell fault (`:31`) | Racing S3 names P0A80. Tactics and Chess name the cells without the fault code. | DEGRADED |
| Discharge-current limit 198 A → 100 A (`:31`) | All three pages (hidden on Chess mobile) | KEPT |
| Caveat: "does not claim a deployed predictive model or that analysis prevented the failure" (`:33`) | Racing S3: "Findings from recorded logs, not a deployed model." Tactics and Chess headline it as "Flagged a dying cell a session early" with no caveat (`page-hex data.js:105`, `8-album-scroll.html:140`). | DEGRADED (see §3.4) |
| Heatmap image `bms-heatmap.png` with caption (`:11-14`) | Chess synthetic bar chart (`:116`) | MISSING / replaced by non-data art |
| Shared loading and diagnostic functions (`:9,21`) | None | MISSING |
| Link Source & Notebooks | All three pages | KEPT |
| 6.9σ outlier, 8 days ahead | Racing dash only (`data.js:131`) | NEW-ONLY (from DS résumé) |

### 1.8 Case study: Interview Platform (`interview.md`)

| Fact / element | New-site location | Status |
|---|---|---|
| Three tools with distinct responsibilities (`:28-32`) | Tactics splits them into three units (`page-hex data.js:113-151`); Chess "3 systems, 1 vault" (`:146-149`) | KEPT |
| 19 MCP tools; Markdown + SQLite backends (`:7,28`) | Tactics Recall-Seed; Chess | KEPT |
| "The calling model generates language; the server supplies source material and validation" (`:28`) | Tactics AI blurb "The model writes; the code checks its sources." (`data.js:42`) | KEPT (paraphrase) |
| `IExperienceStore` interface, WAL mode, stable read/write contract (`:36`) | None | MISSING |
| STARfolio SQLite FTS5 + sqlite-vec (`:30`) | Tactics STARfolio | KEPT |
| Scroll relative viewport anchoring (`:32`) | Tactics Scroll detail | KEPT |
| Challenge hand-off: problem schema, grader, verdict posted back with a correlation identifier (`:38`) | "seeds coding challenges into Scroll" only | DEGRADED |
| CI: Release build, xUnit, stdio protocol from init to tool call (`:42`) | "CI runs stdio protocol end to end" | DEGRADED |
| Citation checks verify identifiers exist, "not a guarantee that every generated statement is true" (`:44`) | "checks citation ids", no limit stated | DEGRADED |
| Treap differential property tests; 20 hand-built mutants; 86–95% on covered code; "test sensitivity, not production reliability" (`:46`) | Tactics Scroll facts. Chess says "Scroll: editor, 86–95% mutation score" with no "on covered code". | DEGRADED |
| Platform architecture diagram (`SystemDiagram.astro:16`) | Chess SVG of three boxes and "1 vault" (`:118`) | DEGRADED |
| Links: Recall-Seed, STARfolio, Scroll, Example Runs (`PROOF.md`) (`:12-20`) | Three repo roots in Tactics. Chess links Recall-Seed only. `PROOF.md` link nowhere. | DEGRADED |

### 1.9 Case study: Race Telemetry Pipeline (`telemetry.md`)

| Fact / element | New-site location | Status |
|---|---|---|
| Two cars, AiM vs CAN, one pipeline (`:6,29`) | Racing S1 (`data.js:26-39`); Tactics; Chess | KEPT |
| 18 sessions Oct 7 2023; 26 files Jul 18 2026 (`:31`) | All three pages | KEPT |
| "File count and session count are different units" (`:31`) | None. Tactics metric adds them side by side: "18 sessions (2023) + 26 files (2026)". | MISSING |
| Content hashes; source-path attribution for duplicates (`:35`) | Hashes in Racing S1. Attribution nowhere. | DEGRADED |
| Isolated per-file failure (`:36`) | Racing S1 | KEPT |
| Hypertable + 1 Hz aggregate → typed FastAPI → Power BI; contract tests (`:37`) | Racing S4 | KEPT |
| Platform and event fields keep car identities explicit (`:38`) | None | MISSING |
| CI: lint, database-free checks, pinned TimescaleDB, preflight assertion, separate test database (`:42`) | Racing S2 has pinned TimescaleDB and the preflight. Lint and separate test DB absent. | DEGRADED |
| Committed data profiles compared in CI (`:44`) | Racing S2 | KEPT |
| Findings 2023: oil-pressure dips under cornering, cooling limits, dead channels. 2026: low coolant flow, inverter overcurrent trips, `Pack_SOC` holding temperature (`:48`) | Racing S2 and S4 | KEPT |
| Image `telemetry.png`, caption "18 sessions from one evening at UTA Autocross; not a full season" (`:11-14`) | None. "UTA Autocross" appears nowhere. | MISSING |
| Image `telemetry-findings.png`, caption "do not establish that engine damage was prevented" (`:15-18`) | None | MISSING |
| Links: Source, Findings & Dashboards, Tests & CI (`:19-25`) | Racing S1, S4, S2 respectively | KEPT |
| Status "Historical 2023 and 2026 datasets" (`:10`) | None | MISSING |

### 1.10 Work index and case-page furniture

| Current item | Current location | New-site location | Status |
|---|---|---|---|
| Work intro: "What I owned, why I built it that way, and evidence you can inspect." | `work.astro:9` | None | MISSING |
| "5 case studies / source-linked evidence" count | `work.astro:12` | Tactics "Lv11" / "11 PROJECTS" (`c-traits.html:125,262`); Chess "4 PROJECTS" (`:151`) | CONTRADICTED across pages (§3) |
| Per-case "My Contribution" and "Project Status" fact box | `[slug].astro:19` | No role/status fields in any new data file | MISSING |
| Full-size image links for phone readability | `EvidenceImage.astro:5` | None | MISSING |

### 1.11 Meta, SEO, performance, accessibility

| Current item | Current location | New site | Status |
|---|---|---|---|
| Unique `<title>` per page containing "Brandon Randle" | `Base.astro:11,30`, `work.astro:7`, `contact.astro:4`, `[slug].astro:15` | "Arcade intro — prototype" (`arcade/index.html:6`); "GRAND PRIX 68 · Attract mode"; "GRAND PRIX 68 · Telemetry"; "FULL STACK TACTICS · C · Disciplines drive the board" (`c-traits.html:6`); "08 · move list, album flip" (`8-album-scroll.html:6`) | MISSING |
| Meta description per page | `Base.astro:12,31` | None on any page | MISSING |
| Canonical URL | `Base.astro:32` | None | MISSING |
| Open Graph + Twitter card, 1200×630 `og.png` | `Base.astro:33-44`, `public/og.png` | None | MISSING |
| Sitemap | `astro.config.mjs:8` | None | MISSING |
| Favicon link | `Base.astro:29` | None (file is reachable via shared `publicDir`, but no `<link>`) | MISSING |
| Static HTML, readable with JavaScript off | all pages (`output: 'static'`) | Arcade needs WebGL + JS. All game text is written by `innerHTML` at runtime. | MISSING |
| Self-hosted fonts | `Base.astro:2-4` | Racing loads Press Start 2P from Google Fonts (`1-attract.html:7-8`, `3-telemetry.html:7-8`). Chess uses system monospace. | DEGRADED (third-party request) |
| Viewport prefetch of internal links | `astro.config.mjs:7` | Iframes preload after the coin step (`main.ts:205`) | KEPT in spirit |
| Skip link, `<main id="main">`, `lang="en"` | `Base.astro:25,47,50` | `lang` on all pages; `<main>` on game pages; no skip link; arcade has no landmarks, headings, or canvas label | DEGRADED |
| One `<h1>` per page, sections with `aria-labelledby` | `index.astro:12-15,31,41` | Arcade and Chess: no `h1`. Tactics swaps `h1` inside a live region, and the fight card has two (`c-traits.html:249,251`). Racing: `h2` only. | DEGRADED |
| Descriptive image alt text | `index.astro:21`, case front matter | Every new `<img>` has `alt=""`. Canvases in Racing have `aria-label` (`1-attract.html:108,115`). | DEGRADED |
| `:focus-visible` outline | `global.css:17` | Racing (`hud.css:37`), Tactics (`hud.css:55`), Chess move buttons (`8-album-scroll.html:21`). Arcade: nothing focusable except one button. | KEPT in games |
| `prefers-reduced-motion` | `global.css:170` | Honoured in all four (`main.ts:11`, `1-attract.js:19,201`, `page-hex/shared/hud.js:5`, `8-album-scroll.html:183`) | KEPT |
| `aria-current` on nav, `.sr-only` "(DOCX)" hint | `Nav.astro:9-11` | No nav | MISSING |
| Layout checked at 390 px (`README.md:39`) | — | Media queries exist for games; arcade has no small-screen or touch handling | DEGRADED |

---

## 2. Résumé coverage (DS résumé → new site)

Intended homes: Racing = experience, Tactics = projects, Chess = professional overview.

### 2.1 Header and education

| Résumé fact | Racing | Tactics | Chess | Should live |
|---|---|---|---|---|
| Phone (985) 343-8406 | missing | missing | missing | Chess last card and Racing results |
| LinkedIn, GitHub, email | present | present | present | — |
| LSU, Baton Rouge | "LSU" only | "LSU" only | "LSU" only | Chess who card |
| GPA 3.83 | missing | missing | missing | Chess who card; Racing grid card |
| B.S. CS, Data Science & Analytics, May 2028 | "CS… May 2028" | "CS + Math" | "class of May 2028" | Chess who card (with concentration) |
| B.S. Mathematics, Computational Mathematics, May 2028 | same | same | same | Chess who card |
| AWS Solutions Architect – Associate, July 2026 | dash timeline only (`data.js:165`) | missing | missing | Chess (own card or who-card fact); Racing grid card |
| Coursework: DS & Analytics, ML, Databases, Probability, Stochastic Processes | missing | missing | missing | Chess "exp" card |

### 2.2 Roles and bullets

| Résumé item | Racing | Tactics | Chess |
|---|---|---|---|
| **Louisiana Blue, incoming DS intern, Spring 2027**: predictive models under PII compliance | dash role + timeline (`data.js:151-155,167`) | missing | org row (`:129`) |
| **RoyOMartin, IS intern, Jun–Aug 2026** | S5 + dash | "Production Telemetry" unit | org row, mislabelled "industrial AI integrations" |
| – 32.4M synthetic alerts → 868 events, Databricks PySpark gaps-and-islands, downtime "as a countable unit to price" | S5 (synthetic kept, Databricks in stack, pricing framing missing); dash drops "synthetic" and "Databricks" | present as "modeling exercise" | missing |
| – Feed quantifying downtime's dollar cost; MVI alerts over TLS to SQL Server; C#/.NET MQTTnet worker as a Linux systemd unit | TLS, MQTTnet, SQL Server present. "Dollar cost" and "Linux systemd unit" missing. | partial | missing |
| – 18% faster ticket resolution via C#/.NET MCP server in Azure DevOps | dash only (`data.js:148`), "Azure DevOps" missing | missing | missing |
| **TigerRacing FSAE, Data Acquisition Lead, Dec 2025–present** | grid role, S1–S4, dash | title never shown | fact bullet |
| – Battery pipeline, cell 43 of 84, 6.9σ, 8 days before ~0 V, directing leads to change batteries | dash (6.9σ, 8 days); S3. "Directing powertrain leads to change batteries" missing. | "Flagged a dying cell a session early" | same, no σ |
| – Evidence of high-RPM oil starvation, cooling limits, dead channels over two seasons; Dockerized Power BI + TimescaleDB + FastAPI | S4 line 2 (says "under cornering", not "high-RPM"); dash says Dockerized | Docker chip on Race Telemetry | pipeline only |
| – Led 8-person Agile team; PostgreSQL member-portal backend; Row-Level Security; GitHub Actions migration pipeline | dash ("led an 8-person team"); S4 line 3 (RLS, 10+ tables, migrations). "Agile" and "GitHub Actions" missing. | missing (Finance-Database unit is a different schema) | missing |
| **St. Charles Parish Homeland Security, Emergency Mgmt Intern, May–Jul 2025** | dash role + timeline | bench unit "Flood Report" with a different data source (§3.6) | "St. Charles HS" |
| – 24 years of free-text transcriptions, regex Python ETL, street-level hotspot frequencies | dash | partial | "emergency management data analysis" |
| – Excel pivot tables, Google Maps heatmaps, presented to director, $3M East Bank Waterworks Project | dash ("pivot tables, heatmaps"; Excel and Google Maps unnamed) | "pivot tables" | missing |
| **LSU College of Engineering, Junior Data Engineer, Nov 2025–present** | dash only | missing | missing |
| – 200k+ mainframe + Workday records, 20 semesters, SQL Server Kimball star schema, informing summer readiness programs for high-failure courses | dash: records, semesters, star schema. "Kimball" and the readiness-program outcome missing. | — | — |
| – Stored procedures documented so staff refresh without an engineer | dash | — | — |
| **LSU, Undergraduate Researcher, Jan 2026–present** | dash only | missing | missing |
| – Tree-sitter harness, 3 code LLMs, 30 task variants, Pass@1/3/5 over 150 generations per configuration | dash (Pass@k and "150 per configuration" missing) | — | — |
| – 48% functional correctness vs 12% strict adoption, Code Llama | dash | — | — |
| **LSU AI Journal Club, Contributor, Sep 2025–present** | dash only | missing | missing |
| – PINN baselines and sampling strategies, astrophysics and nuclear physics | dash (domains missing) | — | — |
| – Julia tutorial to 5 doctoral faculty, DeepONet integration operator | dash | — | — |

Reading the table by page: Racing's main lap (`SECTORS`) is five project cards, four of them FSAE. The seven résumé roles live one level down in the dash, reachable by clicking a 190 px chart (`1-attract.html:26,113`) whose only cue is a hover readout ("click to open the dash", `1-attract.js:52`) that touch devices never see. Tactics states no job at all. Chess states three internships and one title.

### 2.3 Skills

Résumé skills not shown as a Tactics skill chip (`page-hex/shared/data.js:50-57`): NumPy, scikit-learn, PyTorch, Polars, Java, Bash, Databricks, MongoDB, TimescaleDB, ETL/ELT, Tableau, AWS, Linux, Excel, Azure DevOps, MLflow. Of these, NumPy, Databricks and TimescaleDB appear only in Racing stack lines (`data.js:37,65,93`); the rest appear nowhere in the new site.

Tactics chips not on the résumé skills line: TypeScript, React, Electron, .NET MAUI, Yjs + WebSockets, Jupyter, Claude API, Ollama, Win32 / ETW, pytest, Playwright (FastAPI, MQTT, MCP and GitHub Actions appear in résumé bullets). These come from repos, which is fine, but a recruiter comparing the page to the PDF sees two different skill sets: the résumé reads data science / ML, the board reads full-stack / AI tooling. No data-science library (scikit-learn, PyTorch, NumPy) is on the board even though "Data Science" is one of its five disciplines.

---

## 3. Factual inconsistencies

### 3.1 Résumé file vs. everything else (highest risk)

`public/resume.pdf` (linked by all new pages) against the DS résumé and the new pages' own text:

| Fact | `resume.pdf` | DS résumé / new pages |
|---|---|---|
| CS graduation | Expected May 2027 | May 2028 (`page-racing/shared/data.js:5`, Chess `:123`) |
| RoyOMartin dates | June 2026 – Present | June–Aug 2026 (`data.js:145`) |
| Homeland Security dates | May–August 2025 | May–July 2025 (`data.js:105`) |
| Junior Data Engineer | Nov 2025 – June 2026 | Nov 2025 – present (`data.js:121`) |
| Undergraduate Researcher | Jan 2026 – June 2026 | Jan 2026 – present (`data.js:137`) |
| Louisiana Blue, AI Journal Club, GPA | absent | present on the dash |
| RoyOMartin 18% ticket metric | absent (describes the MCP server without a number) | `data.js:148` |
| STARfolio interview model | "MoshiRag full-duplex model" | Tactics: "Claude-powered mock-interview assistant" (`page-hex data.js:136`); GitHub description says "Anthropic-powered" |
| Scroll mutation result | "over 99% detection in a targeted 20-mutant sweep" | "86–95% on covered code" (Tactics `:145`) — both are in the case file as two different measurements; the pages show one each |

The racing dash promises "click a role → résumé" (`3-telemetry.html:91`) and sets the tooltip "…open on résumé" for each lane (`3-telemetry.js:112`). For Louisiana Blue and AI Journal Club the target PDF does not contain the role.

The current site links a third file, `public/Brandon_Randle_SWE.docx`, which also ends the Junior Data Engineer and Researcher roles in June 2026 and omits Louisiana Blue, St. Charles, and the Journal Club. So the current site is also behind the DS résumé; the new racing data is the only surface that matches it.

### 3.2 Names and titles

| Topic | Variants found |
|---|---|
| FSAE team | "LSU Formula SAE (Tiger Racing)" (`page-racing data.js:4`); "Tiger Racing · Formula SAE" (`:30`); "TigerRacing Formula SAE" (`:128`); "LSU Formula SAE" (Tactics `data.js:6`, Chess `:124`, current site). Résumé: "TigerRacing FSAE". |
| St. Charles | "St. Charles Parish Homeland Security" (`data.js:104,159`, correct); "ST. CHARLES HS" (`data.js:104` lane name); "St. Charles HS" (Chess `:129`); "Homeland Security" (Chess `:128`); "Parish homeland security" (Chess `:130`). No "DHS" string exists in the in-scope pages, but the bare "Homeland Security" and "HS" forms create the same federal / high-school misreadings. |
| RoyOMartin role | "Information Systems Intern" (Racing); "industrial AI integrations" and "industrial IT" in the same Chess card (`:129-130`). The résumé work is MQTT ingestion, PySpark modelling, and one MCP server; "AI integrations" overstates the mix. |
| Louisiana Blue | "Louisiana Blue (BCBS)" (`data.js:152`); "an incoming BCBS data science role" (Chess `:130`); résumé says "Louisiana Blue" only. |
| Tactics game title | "FULL STACK TACTICS" (`screen.ts:645`, `c-traits.html:6`); "HEX TACTICS" in racing `DISCIPLINES` (`page-racing/shared/data.js:19`). That export is unused by the in-scope pages, so it is dead data, but it is the rejected name. |

### 3.3 Counts

| Count | Where | Problem |
|---|---|---|
| "3 internships" | Chess `:128,130,151` | Two completed plus one that has not started. The card text says "incoming"; the end card "0–1 · 3 INTERNSHIPS" does not. |
| Projects | Chess "4 PROJECTS" (`:151`); Tactics "Lv11", "11 PROJECTS · 0 LOSSES" (`c-traits.html:125,262`); current site "5 case studies" | Three numbers for the same portfolio. Tactics counts Recall-Seed, STARfolio and Scroll separately and adds four side projects; Chess merges the three and drops Production Telemetry. |
| Roles "running in parallel" | Racing timeline "Four roles" (`data.js:166`) | Matches the résumé (data engineer, FSAE, research, journal club). Correct, but the "NOW = DEC 2026" marker is hard-coded and will go stale. |
| Disciplines | Racing: 3 (systems optimization, prescriptive analytics, AI-integrated workflows; `data.js:16-20`, plus "This track: prescriptive analytics" at `1-attract.js:68`). Tactics: 5 (`page-hex data.js:19-45`). Chess: 4 tiles (full-stack SWE, ML engineering, data science, data engineering; `:126`). | Three taxonomies. "ML engineering" exists only in Chess; "Systems" and "AI" only in Tactics; Chess's top-rated move (Peekbar, "best") belongs to none of its own four tiles. |
| Tactics tier badges | Derived: Full-Stack 4 (gold), Data Engineering 4 (gold), Data Science 3 (silver), AI 3 (silver), Systems 2 (bronze) | The board ranks Full-Stack first and Systems last. The résumé is a data-science résumé and the strongest single metric is the systems one. |

### 3.4 BMS claim strength

- Current case study: retrospective analysis of recorded logs; "does not claim a deployed predictive model or that analysis prevented the failure" (`bms.md:33`).
- DS résumé: pipeline "directing powertrain leads to change batteries, flagging cell 43… 8 days before it collapsed".
- Racing S3 (`data.js:61-63`): consistent with both, keeps "not a deployed model".
- Racing dash (`data.js:131`), Tactics (`page-hex data.js:105`), Chess (`:140`): "Flagged… before it collapsed" / "Flagged a dying cell a session early" with no qualifier.

Mar 3 → Mar 11 is 8 days and one session, so the numbers agree. The risk is tone: two of three pages now read as a live prediction, which the current site deliberately avoided. If the résumé wording is the intended claim, the case-file caveat should be retired on purpose rather than lost by omission.

### 3.5 Unsupported or loosely supported statements

- Chess: "ML engineering — predictive models, sequence models" and "Each one is backed by a project further down the list" (`:126-127`). No ML project is in the Chess list. Support exists outside it: Louisiana Blue (future), the code-LLM research, PINN/DeepONet work, and the public repo `time-series-unsupervised-lap-estimation` (its description mentions sequence models). None is shown.
- Chess and Tactics data: "FRC 3039: reached Worlds, 2023" (`8-album-scroll.html:124`, `page-hex data.js:7`). Not on the DS résumé or current site. It is supported by the public repo `ChargedUp-Quicksilver` (description: Team 3039, reached the Newton field at the World Championship). Only Chess renders it.
- Racing dash: the 18% ticket-resolution metric is on the DS résumé, so it is true by the audit's rule. Earlier project notes excluded the RoyOMartin ticketing MCP from the site as proprietary; showing the number without the system may be fine, but it is a decision to make deliberately.
- Tactics Race Telemetry lists "PostgreSQL" as a skill (`data.js:90`) where the case and résumé say TimescaleDB; there is no TimescaleDB chip.

### 3.6 Flood work described two ways

- Racing dash and résumé: 24 years of free-text transcriptions of coordinators speaking with residents, at St. Charles Parish.
- Tactics bench unit: "Street-level flood incident reports from the Iowa State NWS archive" (`page-hex data.js:192`).

These may be the internship and a public re-creation of it, but the page does not say so, and the linked repo is not public (404).

### 3.7 Internal label leaks

- Chess shows a visible header "08 · move list, album flip" and a "‹ layouts" link (`8-album-scroll.html:97`); inside the arcade only the link text changes (`identity.js:36-37`).
- Racing's back arrow goes to `./` titled "All racing layouts" when opened outside the iframe (`page-racing/shared/hud.js:9`); Tactics' goes to `./index.html` (`page-hex/shared/hud.js:11`). Both indexes list the discarded alternatives.
- Game URLs are development hosts, with Chess pinned to `127.0.0.1:5181` (`main.ts:139-143`). Nothing here is deployable as written.

### 3.8 Content that exists only in discarded files

- `chess-layouts/shared/chess.js:31` has a `prod` banner ("royomartin · MQTT → SQL Server ingest · in production") used by layouts 1–7 but not by layout 8, which is why Production Telemetry vanished from Chess.
- The full "AWS Certified Solutions Architect – Associate" wording appears only in a discarded racing/hex layout; the in-scope dash shortens it to "AWS Solutions Architect – Associate".
- No in-scope or discarded page carries GPA, coursework, phone, or the evidence images.

---

## 4. Recruiter path analysis

### 4.1 Clicks and coded delay to key targets

Arcade timings: first click starts a 2.2 s glide (`main.ts:189`); selecting a game costs 0.65 s launch + 1.35 s dive + 0.45 s fade (`screen.ts:9-10`, `main.ts:226-227,241-244`), then the iframe must have loaded.

| Target | Current site | New site |
|---|---|---|
| Résumé | 1 click, any page (`Nav.astro:11`). Downloads a DOCX. | Mouse: click to begin, wait 2.2 s, click the RÉSUMÉ box, which is 68×18 px of a 256×240 texture (`screen.ts:651`). Keyboard: any key, then R (`main.ts:268,273`). 2 actions. Opens a PDF in a new tab — the stale one. |
| LinkedIn | 1 click from the footer of any page | 3 clicks and about 4.7 s: begin, pick a game, click the bar link |
| Email | 1 click (footer button) | 3 clicks, same path; label reads "Contact" |
| Phone | 2 clicks (Contact page) | not available |
| Name + role + availability | 0 clicks | Name after click 1 + 2.2 s (pill). Role and availability after click 2. |
| Peekbar evidence | 1 click to the case page (image, numbers, 3 links) | 4 clicks to a GitHub repo: begin, Tactics cover, Peekbar unit on the board, "Case study ↗". No on-site evidence. Via FIGHT it is the first cast of round 3, about 25 s in (`c-traits.html:131,239-243,285-300`). |
| Production Telemetry | 1 click (first home card) | Racing: sector 5 of 5, about 70 s into the automatic lap (7 s read + drive per checkpoint; `1-attract.js:7-12,179`), or 5 presses of →, or R for the results table. Tactics: last cast of the fight. Chess: absent. |
| BMS / Race Telemetry | 2 clicks via `/work/` | Racing sectors 1–4 (auto), or Tactics, or Chess beats 5–6 |
| Interview Platform | 1 click | Tactics (three units), Chess beat 8 of 9. Not in Racing. |
| Full experience list (7 roles) | not on site (3 roles) | Racing → click the 190 px mini chart → dash: 4 clicks, then scroll or → through 10 events |
| AWS certification | 2 clicks (Contact) | 4 clicks + 6 steps on the dash |

### 4.2 What a recruiter misses

- **Leaves at the cabinet (no click):** everything. No name beyond "RANDLE", no role, no link.
- **Plays only Racing:** Peekbar, Interview Platform, all side projects, the headshot. Sees four FSAE cards before the internship. Sees the seven roles only if they notice the mini chart is clickable.
- **Plays only Tactics:** every job title and date, graduation date, certification, GPA. The only employer named is RoyOMartin, inside one unit's detail text.
- **Plays only Chess:** RoyOMartin's actual work, the data-engineering job, research, journal club, certification, GPA, and seven of the eleven Tactics projects.
- **On a phone, in Chess:** all fact bullets, i.e. most numbers (`.facts { display: none }` at ≤800 px, `8-album-scroll.html:89`).

There is no skip-intro link and no path between games except back through the cabinet (Esc, 1.4 s glide, pick again; `main.ts:247-264`). Leaving a game resets its iframe (`main.ts:254`), so progress is lost.

### 4.3 Crawlability and sharing

- A link-preview bot (LinkedIn, Slack, iMessage) gets the title "Arcade intro — prototype", no description, no image.
- A crawler that runs JavaScript still sees no content under the landing URL: iframes are created only after the coin step (`main.ts:205`), on other origins.
- With JavaScript off, the arcade is a black page with the static hint text and no links; the game pages show empty shells (Racing: control buttons and "DEMO PLAY"; Tactics: "ROUND WON"; Chess: the prototype header).
- If WebGL is unavailable, `new THREE.WebGLRenderer` (`main.ts:16`) has no try/catch and no fallback, so nothing after it runs.
- The résumé is opened with `window.open` from a canvas hit-test (`main.ts:180-182,313-316`). There is no `<a href>` to the résumé on the landing page, so it cannot be right-clicked, copied, or followed by a crawler.

### 4.4 Accessibility and input

- **Arcade:** the canvas has no role or label; screen-reader users get two spans and one button, after the glide. Game choice by keyboard works (← → Enter), but nothing announces which game is selected. The on-screen hint is keyboard-only wording ("↓ RÉSUMÉ — ESC BACK", `index.html:19`) with no touch equivalent for R or Esc; résumé on touch means hitting the small CRT box.
- **Racing:** arrow keys, Space, A, R, W, S, N, P are all captured at window level (`1-attract.js:234-249`). Space calls `preventDefault` regardless of focus, which blocks Space activation of focused buttons and links; Enter still works. The wheel is captured to scrub the car (`:255-269`). The results overlay is `aria-modal` but does not trap focus. Experience readout on the main page is pointer-hover only (`:54-58`).
- **Tactics:** each project row is a `<button>` that contains an `<a>` (`c-traits.html:155-159`), which is invalid nesting and may not be reachable or clickable consistently across browsers. The wheel over the arena is captured (`:348`). Arrow keys are captured.
- **Chess:** collapsed cards are `height: 0; overflow: hidden` (`8-album-scroll.html:30,205`) but their links stay in the tab order, so Tab lands on invisible links. Esc always exits to the arcade (`identity.js:39`).
- **Positive:** reduced motion is respected everywhere; Racing and Tactics have live regions and labelled controls; focus outlines exist in all three games.

### 4.5 Mobile

- Arcade: three.js plus post-processing on a phone, no reduced-quality path, portrait framing untested, tiny résumé target.
- Racing ≤760 px: reasonable; banner hidden, stack column dropped from results (`1-attract.html:82-100`), four bar links kept in a grid.
- Tactics ≤860 px: stacks; discipline blurbs hidden (`c-traits.html:100`); link labels become two-letter icons (`page-hex/shared/hud.css:90`).
- Chess ≤800 px: facts hidden, past banners hidden; ≤760 px link labels become icons and the sub-line disappears (`chess.css:119-121`).

---

## 5. Stylistic and identity gains

- **It has an identity.** The current site is a well-made dark portfolio with a headline anyone could use. A cabinet marked RANDLE with three original 8-bit covers is specific to one person and is remembered after one visit.
- **The metaphors carry meaning.** Racing for Formula SAE telemetry (car number 68, sectors named INGEST / VALIDATE / DIAGNOSE / SERVE / PRODUCTION) is the pipeline itself. Projects as units with a named opponent ("UIA tree walk", "2 logger formats", "Thin evidence") is a compact problem → result frame the current cards lack. Chess annotations (book / good / best / excellent) rank the work at a glance.
- **Win-first copy.** "Tab activation 539 → 95 ms", "2 cars, 2 logger formats, 1 pipeline", "Pack_SOC = temperature" lead with the result. The current cards lead with a category label.
- **Breadth is finally visible.** Seven résumé roles on one timeline with overlapping lanes shows four concurrent commitments, which no list can. Tactics surfaces eleven projects and lets you filter by discipline or by skill with counts.
- **More current than the live site.** Racing's data is the only surface matching the DS résumé: Louisiana Blue, St. Charles, research, journal club, the 6.9σ / 8-day figures, the 18% metric, and present-tense dates the live site gets wrong (`Experience.astro:5`).
- **Passive mode.** The self-driving lap and the FIGHT sequence present everything without input; Racing ends on a results table with every link (`1-attract.js:97-114`), a better closing screen than the current footer.
- **Persistent identity bar.** LinkedIn, GitHub, résumé and contact are in the top bar of every game, with LinkedIn styled as the primary action in Tactics.
- **PDF instead of DOCX** for the résumé is the right format once the file is replaced.
- **Craft signals engineering.** Hand-built pixel font, indexed-colour CRT, procedural board texture, and reduced-motion handling throughout are themselves evidence for a systems-minded candidate.

---

## 6. Prioritized fix list

### P0 — wrong or broken (fix before anyone sees it)

1. **Replace `public/resume.pdf`** with a PDF export of the DS résumé. Until the other two résumé versions exist, change `RESUMES.ds.label` only after the file is right (`page-racing/shared/data.js:98-100`). Remove or reword "click a role → résumé" if a role is not on the linked file (`3-telemetry.html:91`).
2. **Racing `data.js:147`:** "32.4M alerts" → "32.4M synthetic alerts".
3. **Tactics `data.js:184,193`:** remove the Spotify and Flood Report links, make the repos public, or drop the units. If Flood Report stays, state whether it is the internship work or a public-data re-creation (`:192`).
4. **Rename "St. Charles HS"** to "St. Charles Parish" in `page-racing/shared/data.js:104` and `8-album-scroll.html:129`; change the Chess move line (`:128`) to "St. Charles Parish Homeland Security · RoyOMartin · Louisiana Blue".
5. **Chess `:129`:** "industrial AI integrations" → "Information Systems Intern · MQTT → SQL Server ingestion" (or similar wording taken from the résumé).
6. **Chess `:126-127`:** either add an ML item to the list (research harness, or the lap-estimation repo) or remove "Each one is backed by a project further down the list" and "sequence models".
7. **Chess `:151`:** "3 INTERNSHIPS" → "2 INTERNSHIPS + 1 INCOMING"; reconcile "4 PROJECTS" with Tactics' 11.
8. **Relabel "Case study ↗"** to "Source on GitHub ↗" everywhere it points at a repo; fix Production Telemetry's target (`page-hex data.js:85`).
9. **Strip prototype labels:** page titles on all five HTML files, the Chess header (`8-album-scroll.html:97`), the back links to layout indexes, and "HEX TACTICS" (`page-racing/shared/data.js:19`).

### P1 — landing page and metadata

10. **Put real DOM on the arcade page before any click:** an `h1` with name and role, "Open for Summer 2027", and anchor links for Résumé, LinkedIn, GitHub, Email, plus a "Skip the arcade" link to a plain page. This restores no-JS, crawler, screen-reader and touch access at once.
11. **Port the head block from `Base.astro:26-44`** to the arcade and each game page: title with "Brandon Randle", description, canonical, OG/Twitter tags, favicon. Regenerate `og.png` with the cabinet.
12. **Give each game a real URL** (`/racing/`, `/tactics/`, `/chess/`) that the arcade pushes to history and that works standalone, replacing the dev-host map at `main.ts:139-143`.
13. **Add a WebGL / reduced-data fallback** around `main.ts:16` that shows the DOM from item 10.

### P2 — restore lost content, by page

**Chess (professional overview)**

14. Who card: add GPA 3.83, both concentrations, Baton Rouge, AWS SA-Associate (Jul 2026).
15. Add beats for Junior Data Engineer (200k+ records, 20 semesters), Undergraduate Researcher (48% vs 12%), and RoyOMartin production telemetry (reuse the `prod` banner at `chess.js:31`). Optionally one for AI Journal Club.
16. Stop hiding `.facts` on mobile (`:89`); shorten them instead.
17. Replace the synthetic BMS bars (`:116`) with `bms-heatmap.png` or remove the "per-cell z-score" label.
18. Add `inert` or `visibility: hidden` to collapsed cards so hidden links leave the tab order.
19. Add the phone number to the final card.

**Racing (experience)**

20. Decide what the lap is for. As built it is four FSAE project cards plus one internship, duplicating Tactics. Either make checkpoints the seven roles (moving the pipeline detail to Tactics) or keep the lap and make the dash entry obvious: a labelled button in the control bar (`1-attract.html:121-127`) rather than a clickable 190 px chart.
21. Grid card (`1-attract.js:63-70`): add GPA, AWS certification, and "Incoming: Louisiana Blue, Spring 2027".
22. Dash role lines: restore "Kimball" and "informing summer readiness programs for courses with high failure rates" (`data.js:123`); "Linux systemd unit", "Databricks", "dollar cost of downtime", "Azure DevOps" (`:147-148`); "Row-Level Security via a GitHub Actions migration pipeline" and "Agile" (`:132`); "Pass@1/3/5 over 150 generations per configuration" (`:139`); "astrophysics and nuclear physics" (`:115`).
23. S3: keep the caveat and add "fault session excluded from trend metrics". S1: add "UTA Autocross, one evening" and the files-vs-sessions note. S5: add retry/reconnect, parameterized writes, and the "throughput and cost savings not claimed" line.
24. Embed `telemetry-findings.png` and `telemetry.png` in S4 / S1 with their captions and full-size links.
25. Add the headshot to the grid card with real alt text.
26. Limit the Space-key `preventDefault` to when focus is on `body` (`1-attract.js:241`).

**Tactics (projects)**

27. Expanded unit card: add a second link row per project — Peekbar "Performance evidence" and "Windows release"; Recall-Seed "Example runs (PROOF.md)"; Race Telemetry "Findings & dashboards" and "Tests & CI".
28. Add `peekbar-dash.png` and `bms-heatmap.png` to the Peekbar and BMS expanded cards.
29. Restore the dropped caveats in `detail`: Peekbar measurement scope; BMS "from recorded logs"; Scroll "on covered code" in `facts` (`data.js:146`); citation-check limits for Recall-Seed.
30. Show `ME.role` in the id bar, and add a one-line thesis; the page currently never says what he does for work.
31. Skills: add TimescaleDB, Databricks, NumPy chips where the projects use them, and decide whether résumé-only skills (scikit-learn, PyTorch, AWS, Tableau, MLflow, Java) get a non-project row.
32. Fix the nested `<a>` inside `<button>` (`c-traits.html:155-159`) by making the row a `div` with a separate toggle button.
33. Consider reordering or re-weighting so Systems is not the bronze badge (for example, tag Peekbar's profiler work or add `false-sharing-demo`).

### P3 — consistency pass

34. One spelling for the team ("Tiger Racing (LSU Formula SAE)") across all data files.
35. One target-role sentence, used on all three pages, aligned with the résumé being linked.
36. One discipline taxonomy, or an explicit statement that Chess's four areas and Tactics' five disciplines are different cuts.
37. Decide deliberately on three claims and apply the decision everywhere: BMS "flagged before collapse" wording, the 18% RoyOMartin metric, and FRC 3039.
38. Keep the written case studies. The simplest route is to leave `/work/<slug>/` on the Astro site, restyled, and point every "Case study" button at it; then the label becomes true and the diagrams, images, limits and source links return without rewriting anything.
39. Update the current site's own stale facts if it stays live during the rebuild: Junior Data Engineer end date (`Experience.astro:5`) and the linked DOCX.
