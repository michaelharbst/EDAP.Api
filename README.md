# EDAP — Engineering Data Integration & Analytics Platform

EDAP is a full-stack prototype for analyzing engineering delivery processes using Jira issue histories. It combines Jira Cloud integration, a relational data model and Python analytics with an ASP.NET Core API and a React user interface.

## Why EDAP?

Current issue status alone does not explain where work has spent time, whether it followed the expected workflow, or how predictable delivery has been. EDAP reconstructs historical status transitions to help engineering teams, Jira administrators and delivery leads identify waiting time, review bottlenecks and deviations from an expected process. The results are intended to support investigation and improvement rather than individual performance evaluation.

## Key capabilities

- Import Jira Cloud projects, work items and paginated changelogs through the REST API.
- Re-import source data without duplicating existing work items or change events in sequential imports; report new, updated, unchanged and missing items.
- Analyze cycle time and alternative lead-time measurements, including P50 and P85, with individual work item drill-down.
- Compare Time in Status and workflow duration across up to five projects; filter by completion state, reopened items and weekdays.
- Evaluate process conformance against a configurable expected status sequence.
- Generate reproducible synthetic projects without accessing Jira Cloud.
- Register and authenticate users, with separate Analyst and Admin permissions.

## Architecture

```mermaid
flowchart LR
    U[Admin / Analyst] --> R[React UI]
    R -->|HTTP via Vite proxy| A[ASP.NET Core API]
    A -->|EF Core / Identity| D[(SQL Server)]
    A -->|Launch Python CLI / JSON output| P[Python analytics and import]
    J[Jira Cloud REST API] -->|Issue data and changelogs| P
    S[Synthetic generator] -->|Shared loaders| D
    P -->|pyodbc / parameterized SQL| D
```

EDAP is split into two repositories:

| Repository | Responsibility |
| --- | --- |
| [EDAP.Api](https://github.com/michaelharbst/EDAP.Api) | REST API, authentication, authorization, EF Core schema and migrations, React frontend |
| [EDAP.Dataengineering](https://github.com/michaelharbst/EDAP.Dataengineering) | Jira extraction, transformation, transactional loading, synthetic data and analytics |

SQL Server provides the shared persistence layer. ASP.NET Core starts Python command-line processes for imports and analysis and consumes their JSON output. The browser does not communicate directly with Python, SQL Server or Jira. EF Core owns the database schema; Python operates on that schema using parameterized SQL.

The frontend caches analysis requests in memory, including in-flight requests. Cache entries are invalidated when data or relevant workflow configuration changes, and when the session token changes. Backend analysis concurrency is limited to two Python processes in a single API instance.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, JavaScript, Vite, Recharts |
| Backend | C#, ASP.NET Core (.NET 10), ASP.NET Core Identity |
| Persistence | SQL Server / SQL Server Express, Entity Framework Core 10 |
| Data engineering and analytics | Python (3.14.8), requests, pyodbc, python-dotenv |
| External integration | Jira Cloud REST API v3 |
| Testing | pytest, Postman, manual UI and integration checks |
| Planning and version control | Jira, Git, GitHub |


## Application Screenshots

### Cycle Time Analysis

Cycle time distribution, percentile metrics and individual work item drill-down.

![Cycle Time Analysis](docs/screenshots/cycle-time.png)

### Process Analysis

Comparison of workflow performance and process conformance across multiple projects.

![Process Analysis](docs/screenshots/process-analysis.png)

### Administration

Project-specific workflow configuration, Jira data import and import statistics.

![Administration](docs/screenshots/administration.png)


## Installation and local setup

The default setup targets Windows with SQL Server Express and Windows Authentication. Jira access is **not required** for synthetic data generation or analytics. Live Jira import is optional.

### 1. Prerequisites

- Git and PowerShell.
- .NET 10 SDK.
- Python 3.12 or later (3.12 is a suggested starting version; use a version compatible with the pinned Python dependencies).
- A Node.js 24.21.0 LTS version compatible with the Vite version in `ClientApp/package.json` (Node.js 24 LTS is recommended).
- SQL Server Express with the `SQLEXPRESS` instance running, or another accessible SQL Server instance.
- Microsoft ODBC Driver 17 for SQL Server (or configure the installed compatible driver in `.env`).

Visual Studio and VS Code are useful but not required for the command-line setup.

### 2. Clone both repositories

Run in PowerShell from a directory where you want the project installed:

```powershell
mkdir EDAP
cd EDAP
git clone https://github.com/michaelharbst/EDAP.Api.git
git clone https://github.com/michaelharbst/EDAP.Dataengineering.git
```

The commands below assume these repositories are sibling directories. You need read access to both repositories.

### 3. Set up Python

```powershell
cd EDAP.Dataengineering
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` if your SQL Server instance, database name or ODBC driver differs from the defaults:

```dotenv
JIRA_BASE_URL=https://example.atlassian.net
JIRA_EMAIL=user@example.com
JIRA_API_TOKEN=not-configured
DB_SERVER=localhost\SQLEXPRESS
DB_NAME=EDAP
DB_DRIVER=ODBC Driver 17 for SQL Server
```

The current settings loader requires all six variables. Placeholder Jira values are sufficient for the synthetic and analytics paths; do not attempt a live import with placeholders. Keep `.env` local and never commit real credentials.

### 4. Configure the API and database

```powershell
cd ..\EDAP.Api
dotnet restore
```

The default connection string in `appsettings.json` uses `localhost\SQLEXPRESS`, database `EDAP` and Windows Authentication. The API and Python must point to the same database. If needed, override it locally using User Secrets:

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost\SQLEXPRESS;Database=EDAP;Trusted_Connection=True;TrustServerCertificate=True;"
```

Override the development-specific Python paths using User Secrets rather than committing your local paths:

```powershell
$pythonRoot = (Resolve-Path ..\EDAP.Dataengineering).Path
dotnet user-secrets set "Python:Executable" "$pythonRoot\.venv\Scripts\python.exe"
dotnet user-secrets set "Python:WorkingDirectory" "$pythonRoot"
dotnet user-secrets set "Python:AnalysisScript" "run_analysis.py"
dotnet user-secrets set "Python:ImportScript" "run_import.py"
```

Create the local administrator credentials before starting the API. Replace the example email and password with your own values; the password must contain at least eight characters, an uppercase and lowercase letter, and a digit.

```powershell
dotnet user-secrets set "Admin:Email" "admin@example.com"
dotnet user-secrets set "Admin:Password" "REPLACE_WITH_YOUR_OWN_PASSWORD"
```

User Secrets are for local development and are not a production secret store. The administrator is created on startup if the configured account does not exist. Changing the configured password does not reset an existing account's password.

### 5. Apply database migrations

Install the EF Core CLI tool if it is not already available:

```powershell
dotnet tool install --global dotnet-ef --version 10.0.14
```

If already installed, use a compatible EF Core 10 tool version. From the API repository root:

```powershell
dotnet ef database update -- --environment Development
```

The SQL Server instance must be running and your Windows account must have the necessary database creation/schema modification permissions. The migrations create the application and Identity schema. Alternatively, Visual Studio's Package Manager Console supports `Update-Database` with the API project selected.

### 6. Generate demo data

From the API repository root:

```powershell
cd ..\EDAP.Dataengineering
.\.venv\Scripts\python.exe .\main.py
```

This generates six deterministic synthetic projects (3,300 work items in total):

| Project key | Project | Work items |
| --- | --- | ---: |
| HEALTH | Healthy Team - Demo | 100 |
| BOTTLE | Bottleneck Team - Demo | 100 |
| UNSTAB | Unstable Team - Demo | 100 |
| HEALTHY | Healthy Team | 1,000 |
| BOTTLENECK | Bottleneck Team | 1,000 |
| UNSTABLE | Unstable Team | 1,000 |

The three smaller datasets are intended for quick demonstrations. The larger datasets illustrate analysis of larger project histories. Generation writes directly to SQL Server and does not create Jira issues or import-history records. Re-running unchanged scenarios sequentially should not duplicate work items or change events. See the [Python repository](https://github.com/michaelharbst/EDAP.Dataengineering) for details.

### 7. Start the API

In a PowerShell terminal:

```powershell
cd ..\EDAP.Api
dotnet dev-certs https --trust
dotnet run --launch-profile https
```

Keep this terminal open. The HTTPS development endpoint is `https://localhost:7204`; the HTTP endpoint is `http://localhost:5232`. The API initializes the Admin and Analyst roles on startup.

### 8. Start the React frontend

Open a second terminal in `EDAP.Api/ClientApp`:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open `http://localhost:5173` (or the address printed by Vite). The Vite development proxy forwards `/api` requests to `https://localhost:7204`. If the API port is changed, update `ClientApp/vite.config.js` accordingly.

### 9. Sign in and verify the installation

1. Sign in using the administrator credentials configured above.
2. Select a demo project in Cycle Time and inspect a work item by clicking a chart point.
3. Open Process Analysis and compare the three demo projects.
4. Open Administration and inspect or modify the expected workflow for a project. Save or reset the configuration.
5. Log out, register a new account and sign in as an Analyst. Verify that Administration is not shown.

### Optional: enable live Jira Cloud import

Replace the three placeholder Jira settings in the Python `.env` with your own Jira Cloud site URL, account email and compatible API token. The account must have access to the project, work items and their changelogs. The implementation uses email/API-token basic authentication against the configured Jira Cloud site.

In Administration, enter an accessible Jira project key and choose **Import Jira data**. Import history and counts are recorded by the API. A repeated import of unchanged source data should produce no new work items. Missing source items remain in the database; no automatic deletion is performed.

## Roles and security

| Capability | Analyst | Admin |
| --- | --- | --- |
| View projects and analyses | Yes | Yes |
| Inspect individual work items | Yes | Yes |
| Modify or reset workflow configuration | No | Yes |
| Trigger Jira imports and view import history | No | Yes |

New self-registered accounts receive the Analyst role. Authorization is enforced by the API, not only by frontend navigation. The application uses ASP.NET Core Identity bearer tokens, password validation and failed-login lockout. Tokens are held in frontend memory. The application is designed for local demonstration, not production deployment.

## Testing and quality assurance

The developer reported 217 passing Python tests in the development environment after renewing the Jira API token. These include unit, integration and ETL end-to-end tests. Some integration tests require the original Jira test fixtures; see the Python README before running the full suite. API and UI behavior have also been exercised with Postman and manual testing. New import statistics and recent UI changes rely primarily on manual verification and static review. This is not a claim of full automated regression coverage.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| API fails on startup | Database migrations, SQL Server availability, administrator User Secrets |
| Python process fails to start | `Python:Executable`, `Python:WorkingDirectory`, installed dependencies |
| Python configuration error | All six variables in `.env` are present |
| SQL connection failure | Instance name, installed ODBC driver, Windows account permissions, matching database settings |
| Frontend returns 502 | API is running on HTTPS port 7204 and Vite proxy configuration matches |
| No projects are displayed | Run the synthetic pipeline after applying migrations |
| Jira import fails | Valid token, Jira URL, project key and project permissions |
| Analysis is slow | Available memory, SQL query latency and queued Python processes |

## Scope and known limitations

- Workflow configuration supports a fixed ordered set of standard status names, ending in `Done`; arbitrary Jira workflows and status mappings are not yet supported.
- Imports are full-project imports, not incremental synchronizations. Missing items are retained. Historical changes are assumed to have stable source identities.
- Analysis results depend on the quality and completeness of the available history and the chosen workflow definition.
- Synthetic data illustrates process behavior; it is not a simulation of team capacity or a benchmark of actual team productivity.
- Weekday measurements exclude weekends, not holidays or non-working hours.
- In-flight analyses may continue after a user leaves a page; end-to-end cancellation and bounded cache eviction are future improvements.
- Email verification, password recovery, token refresh UI and production deployment are outside the current prototype scope.
- The application has been tested in the developer's environment. A clean installation on a second Windows machine has not yet been verified.

## Project context

EDAP was developed as an individual full-stack course project in December 2026. Its focus is the intersection of Jira integration, software delivery analytics, data engineering and practical process improvement. Detailed implementation and analytical methodology are documented in the [companion Python repository](https://github.com/michaelharbst/EDAP.Dataengineering).
