@echo off
title Study Assistant Launcher

echo Starting Spring Boot Backend on port 8080...
start "Spring Boot Backend (8080)" cmd /k "cd /d %~dp0backend && .\mvnw spring-boot:run -Dspring-boot.run.profiles=local"

echo Starting React + Vite Frontend on port 5173...
start "React Frontend (5173)" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 4 /nobreak >nul
start http://localhost:5173