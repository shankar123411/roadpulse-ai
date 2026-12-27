@echo off
echo Starting RoadPulse AI (Python ANPR + Java Spring Boot + Next.js Frontend)...

start "RoadPulse Python AI (:8000)" cmd /k "cd /d D:\Portfolio_Projects\09_RoadPulse_AI_Traffic\python-ai-service && python -m uvicorn app:app --host 0.0.0.0 --port 8000"

for /d %%i in ("C:\Program Files\Eclipse Adoptium\jdk-21*") do set "JAVA_HOME=%%i"
start "RoadPulse Java Backend (:8080)" cmd /k "cd /d D:\Portfolio_Projects\09_RoadPulse_AI_Traffic\java-challan-backend && "%JAVA_HOME%\bin\java.exe" -jar target\challan-backend-1.0.0.jar"

start "RoadPulse Next.js Frontend (:3000)" cmd /k "cd /d D:\Portfolio_Projects\09_RoadPulse_AI_Traffic\frontend && npm run dev"

timeout /t 6 /nobreak >nul
start http://localhost:3000
