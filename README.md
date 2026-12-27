# RoadPulse AI — Erode & NH-544 Smart Traffic ANPR & QR E-Challan System

A full-stack microservices Traffic Enforcement & GovTech application built for the **Erode City & Erode–Coimbatore NH-544 Corridor**, combining **Next.js 15 (TypeScript + Tailwind CSS v4 + Framer Motion + Web Audio SFX)**, **Java 21 Spring Boot 3**, and **Python FastAPI + OpenCV + Gemini Vision AI**.

---

## Key Features
- **10-Node Erode & NH-544 Corridor Monitor:** Live node switching across Erode Main (`Bus Stand`, `GH Roundabout`, `Brough Rd`), Erode Local (`Bhavani Rd`, `Surampatti`, `Thindal`, `Karungalpalayam`), NH-544 (`Chithode`, `Avinashi Bypass`), and `Coimbatore (Gandhipuram)`.
- **Multi-Modal ANPR & Violation Detection (Python AI):**
  - **Photo Mode:** Supports `.jpg`, `.png`, `.webp` vehicle images + 3 instant corridor samples.
  - **Video Mode:** Extracts keyframes from `.mp4` / `.mov` traffic clips + built-in NH-544 sample `.mp4` generator.
  - **Live Webcam Mode:** Captures live camera frames for instant ANPR analysis.
- **Java 21 Spring Boot Core & Legal Engine:**
  - Automated **QR-Verified E-Challan PDF** generation (`OpenPDF` + `ZXing`).
  - **Repeat Offender Surcharge:** Automatically applies a `+50%` penalty escalation on repeat violations.
  - **1 Portal, 2 Roles:** Officer (`Command & Scanner`, `Challan Ledger`, `Disputes` approval/rejection) + Public Motorist (`Citizen Lookup`, online `Pay Fine`, and `Raise Dispute`).
- **Tactile Web Audio UI Sound Effects:** Synthesized zero-latency sound effects for tab switches, camera relays, mode toggles, ANPR radar scans, and challan dispatch (with a header `SFX On / Muted` toggle).

---

## Architecture
- **Frontend (`frontend/`, Port `3000`):** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Framer Motion, Web Audio API
- **Core Backend (`java-challan-backend/`, Port `8080`):** Java 21, Spring Boot 3, Spring Data JPA, H2 / PostgreSQL, OpenPDF + ZXing
- **AI Microservice (`python-ai-service/`, Port `8000`):** Python 3, FastAPI, OpenCV, Pillow, Gemini Vision API

---

## Run Locally (Windows)
Double-click `START_ALL.bat` -> opens `http://localhost:3000`.
