# GreenRoutingSystem — Carbon-Aware Cloud Workload Scheduling Middleware

**Author:** Alen Mathew (MSc Computer Science – Network Engineering, University of Greenwich, London, UK)

## Overview
**GreenRoutingSystem** is a lightweight, grid-aware REST API middleware prototype built on **ASP.NET Core 9** and **PostgreSQL**. It reduces Scope 2 and Scope 3 carbon emissions from recurring cloud compute jobs—such as overnight database backups, storage replications, and analytics pipelines—by aligning execution windows with real-time electricity grid carbon intensity forecasts.

Instead of running non-urgent tasks blindly on rigid timers during peak fossil-fuel demand, the middleware ingests live half-hourly grid telemetry from the **UK National Energy System Operator (NESO)** Carbon Intensity API, isolates low-carbon renewable valleys, and logs verified carbon offsets in a relational compliance ledger.

---

## Core Architecture
* **`Program.cs`**: Configures global dependency injection, registers Entity Framework Core with PostgreSQL (port 5432), and manages typed `IHttpClientFactory` connection pools to prevent TCP socket exhaustion.
* **`TasksController.cs` (`/api/tasks/schedule` & `/api/tasks/metrics`)**: Asynchronous REST endpoints protected by a strict `TaskSubmissionDto` metadata validation contract. Evaluates incoming workload size (`DataSizeInGB`) against a `210 gCO₂/kWh` peak grid baseline, calculates net CO₂ saved in grams, and commits records atomically via `await SaveChangesAsync()`.
* **`CarbonFetcherService.cs`**: Outbound telemetry client querying the official UK National Grid Carbon Intensity API, wrapped inside a defensive `try-catch` fallback matrix to guarantee zero downtime during network timeouts or firewall blocks.
* **`LiveTrafficSimulator.cs`**: Non-blocking `BackgroundService` that simulates realistic enterprise workloads every 12 seconds to validate end-to-end ingestion, valley optimization, and database persistence.
* **`wwwroot/index.html`**: Lightweight HTML5, CSS, and vanilla JavaScript dashboard displaying live KPI counters, recent compliance ledger entries, and real-time carbon valley curves rendered on an HTML5 `<canvas>`.

---

## Quick Start (Local Development)
1. **Prerequisites:** .NET 9.0 SDK and PostgreSQL 16+ running on `localhost:5432`.
2. **Configure Database:** Update `ConnectionStrings:DefaultConnection` inside `appsettings.json` with your local PostgreSQL credentials.
3. **Run Migrations & Start Server:**
   ```bash
   dotnet ef database update
   dotnet run
   ```
4. **Open Dashboard:** Navigate to `https://localhost:<port>/index.html` in your browser to view live telemetry and carbon savings.
