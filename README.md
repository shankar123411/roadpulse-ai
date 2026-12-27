# VahanGuard AI — Smart Traffic Violation & ANPR E-Challan Portal

A full-stack microservices GovTech application combining **Next.js (React + Tailwind + Framer Motion)**, **Java 21 Spring Boot 3**, and **Python FastAPI + OpenCV AI**.

## Architecture
- **Frontend (`frontend/`, Port `3000`):** Next.js 15, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Core Backend (`java-challan-backend/`, Port `8080`):** Java 21, Spring Boot 3, Spring Data JPA, H2/PostgreSQL, OpenPDF + ZXing QR E-Challan PDF Generator
- **AI Microservice (`python-ai-service/`, Port `8000`):** Python 3, FastAPI, OpenCV Contour ANPR, Helmet/Violation Detection, Optional Gemini Vision

## Run Locally (1-Click)
Double-click `START_ALL.bat` -> opens `http://localhost:3000`.
