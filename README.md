# HR Dashboard (React + Express + SQLite)

A full-stack HR dashboard with authentication, roles, task management and time/location logging, built with React, Express and SQLite.

## Screenshots

**Manager: task orchestration.** Assign tasks to employees and track status and target dates.

![Manager task orchestration](images/IMG_20261203_114049_530.jpg)

**Manager: live employee tracking.** See who is checked in and who is out, with location and duration.

![Manager employee tracking](images/IMG_20261203_114051_413.jpg)

**Employee: dashboard.** Active tasks, recorded shifts and leave balance at a glance.

![Employee dashboard](images/IMG_20261203_114044_074.jpg)

**Employee: tasks.** Assigned work with due date and status updates.

![Employee tasks](images/IMG_20261203_114046_481.jpg)

**Manager: assign shifts** and **employee: my shifts.**

![Manager assign shift](images/IMG_20261203_114039_571.jpg)

![Employee my shifts](images/IMG_20261203_114041_328.jpg)

> **How it was built:** I defined the requirements and iterated on the product, and used AI coding tools (Cursor) to generate and refine much of the code. Most commits in this history come from that AI agent.

> **Demo only:** the seed accounts below are sample data for local testing. Do not deploy with the default credentials or the default `JWT_SECRET`.

## Features
- JWT auth (email + password) with roles: Employee, Viewer, Manager
- On login, captures user geolocation and timestamp
- Employee/Viewer/Manager Dashboards with role-based access
- Manager can assign/edit/delete tasks and set required hours per location
- SQLite persistence with seed data
- Tailwind CSS UI

## Quick Start (single command)
Run this from the repository root:

```bash
npm start
```

This will install all dependencies (root, server, client) and run both apps concurrently.

- Frontend: http://localhost:5173
- Backend: http://localhost:4000

## Default Seed Users
- Manager: manager@acme.com / Password123!
- Viewer: viewer@acme.com / Password123!
- Employee A: alice@acme.com / Password123!
- Employee B: bob@acme.com / Password123!

## Environment
Backend reads `JWT_SECRET` from `server/.env` if provided. Defaults to a development secret.

## Scripts
- `npm start`: Install deps and run both frontend and backend
- `npm run dev`: Run both apps (requires deps preinstalled)

## Tech
- Backend: Node.js, Express, better-sqlite3, JWT, bcrypt
- Frontend: React (Vite), React Router, Axios, Tailwind CSS

## Windows Installation
- Option 1 (recommended): PowerShell auto installer
  - Open PowerShell in the repo folder and run:
    ```powershell
    .\scripts\windows-install.ps1 -Run
    ```
    This will:
    - Install Node.js LTS via winget/choco if needed
    - Install all dependencies (root, server, client)
    - Start both dev servers

- Option 2: Batch wrapper
  - Double-click `scripts\windows-install.bat` or run in Command Prompt:
    ```bat
    scripts\windows-install.bat -Run
    ```

- Manual
  - Install Node.js LTS from `https://nodejs.org`
  - In repo root:
    ```bat
    npm install
    npm --prefix server install
    npm --prefix client install
    npm run dev
    ```

Notes:
- If `winget` is not available, the script falls back to Chocolatey if present.
- If neither is available, please install Node.js LTS manually then re-run the installer.
