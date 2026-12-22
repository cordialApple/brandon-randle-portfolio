---
order: 5
title: Race Telemetry Pipeline
category: Data Engineering
accent: blue
summary: One pipeline that takes raw logs from two Formula SAE cars into a database, an API, and Power BI dashboards.
outcome: Traced the 2023 car's oil pressure loss to braking
stack: Python · TimescaleDB · FastAPI · Power BI · GitHub Actions
role: Built the parsers, database, API, dashboards, tests, and analysis.
status: Working · One day of data per car
image:
  src: /assets/oil-braking.png
  alt: Line chart of oil pressure falling to 1.3 bar after the brakes go on, against 3.1 bar expected from RPM and oil temperature
  caption: 2023 car. Average oil pressure falls to 1.3 bar after braking, where RPM and oil temperature predict 3.1.
secondaryImage:
  src: /assets/telemetry-dashboard.png
  alt: Power BI findings page for the 2023 car, covering oil pressure under braking, coolant temperature, throttle use, and flat channels
  caption: Findings page of the 2023 dashboard.
links:
  - label: Source Code
    href: https://github.com/cordialApple/tiger-racing-telemetry-pipeline
  - label: Findings & Dashboards
    href: https://github.com/cordialApple/tiger-racing-telemetry-pipeline/tree/main/reports
  - label: Oil Pressure Analysis
    href: https://github.com/cordialApple/time-series-unsupervised-lap-estimation
---
## The Problem

The 2023 combustion car logged with AiM. The 2026 electric car logs over CAN. No channel names overlap. I needed one path into analysis that did not treat them as the same car.

The data is 18 sessions from October 7, 2023 and 26 files from July 18, 2026.

## What I Built

- **Safe reruns.** Files are keyed by content hash, so loading one twice changes nothing.
- **Isolated failures.** A bad file fails alone. The rest still load.
- **One API.** Power BI reads typed FastAPI endpoints over TimescaleDB. Tests check that both sides agree on the columns.
- **Separate cars.** Every session records its car and event. Sensor specs stay per car.

## What the 2023 Data Showed

- **Braking costs oil pressure.** Above 5,000 RPM, it falls 1.9 bar per g of braking, in 8 of 8 runs. Cornering shows no measurable loss. Drivers lift as they brake, so part of the drop may be throttle.
- **Most channels were dead.** 50 of 82 read zero all day, including wheel speed and gear.
- **The logger was crooked.** It sat about 37 degrees off axis, so I corrected acceleration before using it.

## What the 2026 Data Showed

- **Coolant probably stopped at times.** Flow read zero for 14% of the time the motor turned. The sensor is uncalibrated, so I read it as moving or not moving.
- **The inverter tripped 11 times.** Every trip came in a pull that reached about 300 A.
- **`Pack_SOC` is not state of charge.** It is a pack temperature.

## How I Checked It

CI runs the full test suite against a real TimescaleDB. It also compares each dataset's profile with a saved baseline, so an unexpected change fails the build.

This is one day per car. It is enough to say what to inspect, not enough to confirm a fix.
