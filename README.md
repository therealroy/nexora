# Nexora AI - Auto Job Agent Platform

An end-to-end, AI-powered job search, resume parsing, application automation, and career intelligence platform. Built with a clean **ASP.NET Core Web API** backend and a modern **React (Vite + TypeScript)** frontend.

---

## 📁 Repository Structure

The project is structured into two completely independent, decoupled applications:

```text
auto-job-agent/
│
├── Frontend/                               # Independent React (Vite) Application
│   ├── public/                             # Static assets
│   ├── src/
│   │   ├── api/                            # Axios API clients & endpoints
│   │   ├── auth/                           # Auth context & Protected routes
│   │   ├── components/                     # Modular UI components (Jobs, Admin, Projects, etc.)
│   │   ├── pages/                          # Application pages & Admin views
│   │   ├── types/                          # TypeScript interfaces & types
│   │   ├── App.tsx                         # Router configuration
│   │   └── main.tsx                        # React application root
│   ├── .env                                # Environment variables (API Base URL, OAuth)
│   ├── .env.example
│   ├── package.json                        # Dependencies & scripts
│   ├── tsconfig.json                       # TypeScript configuration
│   └── vite.config.ts                      # Vite server & proxy configuration
│
└── Backend/                                # Independent ASP.NET Core Web API
    ├── AutoJobAgent.sln                    # Visual Studio Solution File
    ├── AutoJobAgent.slnx                   # Modern XML Solution File (VS 2022 v17.10+)
    ├── AutoJobAgent.db                     # Seeded SQLite Database
    ├── SQL/                                # Stored procedures & administrative SQL scripts
    ├── tests/
    │   └── AutoJobAgent.Tests/             # xUnit test suite
    │
    └── AutoJobAgent.API/                   # Web API Project
        ├── Controllers/                    # REST API Controllers (Auth, Jobs, Admin, etc.)
        ├── Helpers/                        # Common models, validators, and custom attributes
        ├── Models/                         # Domain entities, enums, and request/response DTOs
        ├── Services/                       # Service implementations, connectors, and background jobs
        ├── Data/                           # ApplicationDbContext, EF Core migrations & seeders
        ├── Properties/                     # launchSettings.json (IIS Express, http, https)
        ├── appsettings.json                # Database, JWT, AI, and SMTP settings
        ├── appsettings.Development.json    # Development settings
        ├── AutoJobAgent.API.http           # HTTP test file
        ├── Program.cs                      # Application pipeline, CORS, Swagger, DI
        └── AutoJobAgent.API.csproj         # Project file & NuGet dependencies
```

---

## 🛠️ Technology Stack

### Backend
- **Framework:** ASP.NET Core (.NET 10.0)
- **Database:** SQLite (default for development) / Microsoft SQL Server
- **ORM & Data Access:** Entity Framework Core, Dapper
- **Authentication:** ASP.NET Core Identity, JWT Bearer Tokens, Google OAuth 2.0
- **Validation:** FluentValidation
- **Logging:** Serilog (Console & Rolling File)
- **Email:** MailKit / MimeKit (Gmail SMTP supported)
- **API Documentation:** Swagger / OpenAPI (Swashbuckle)
- **Testing:** xUnit, Moq, Microsoft.AspNetCore.Mvc.Testing

### Frontend
- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **State & Data Fetching:** TanStack React Query v5, Axios
- **Routing:** React Router v7
- **UI Components & Icons:** Lucide React, SweetAlert2, Recharts

---

## 💻 How to Configure the Project on a New Machine (Step-by-Step)

Follow this complete setup guide to configure and run the entire project on any new Windows, macOS, or Linux development machine.

### Step 1: Install Required Software & SDKs

Before running the project, install the following tools:

1. **.NET 10.0 SDK:**
   - Download and install the latest [.NET 10.0 SDK](https://dotnet.microsoft.com/download/dotnet/10.0).
   - Verify installation in your terminal:
     ```bash
     dotnet --version
     ```
2. **Node.js (v18 or higher) & npm:**
   - Download and install [Node.js LTS](https://nodejs.org/).
   - Verify installation:
     ```bash
     node -v
     npm -v
     ```
3. **Development IDE (Choose one):**
   - **Microsoft Visual Studio 2022** (v17.10+ recommended) with the **"ASP.NET and web development"** workload.
   - **Visual Studio Code** with the *C# Dev Kit* and *ESLint/Prettier* extensions.
4. **Git:**
   - Install [Git](https://git-scm.com/).

---

### Step 2: Clone the Repository

Open your terminal or command prompt and clone the repository:

```bash
git clone <your-repository-url>
cd auto-job-agent
```

---

### Step 3: Configure the Backend

The backend is located in `Backend/AutoJobAgent.API`. It uses SQLite out-of-the-box, meaning **no separate database server installation is required to start developing**.

#### 1. Setup Configuration File
Inspect or edit `Backend/AutoJobAgent.API/appsettings.json` (or `appsettings.Development.json`):

```json
{
  "ConnectionStrings": {
    "SqliteConnection": "Data Source=AutoJobAgent.db",
    "DefaultConnection": "Server=localhost;Database=AutoJobAgentDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True"
  },
  "UseSqlite": true,
  "Jwt": {
    "Secret": "SuperSecretKeyForJobAgentApplicationSystem2026!#$AutoJobAgentLTS",
    "Issuer": "AutoJobAgentAPI",
    "Audience": "AutoJobAgentClient",
    "ExpiryHours": 24
  },
  "Frontend": {
    "BaseUrl": "http://localhost:3000"
  },
  "EmailSettings": {
    "SmtpServer": "smtp.gmail.com",
    "SmtpPort": 587,
    "SenderName": "Nexora AI",
    "SenderEmail": "your-email@gmail.com",
    "Username": "your-email@gmail.com",
    "Password": "YOUR_GMAIL_16_DIGIT_APP_PASSWORD"
  }
}
```

#### 2. Choose Your Database:
- **SQLite (Recommended for quick local setup):**
  - Keep `"UseSqlite": true`.
  - The application automatically initializes and seeds the SQLite database (`AutoJobAgent.db`) on the first run.
- **Microsoft SQL Server (Optional):**
  - Set `"UseSqlite": false`.
  - Update `"DefaultConnection"` with your SQL Server connection string.

#### 3. Trust the ASP.NET Development Certificate:
Run the following command once to trust local HTTPS certificates:
```bash
dotnet dev-certs https --trust
```

#### 4. Restore & Build the Backend:
```bash
cd Backend/AutoJobAgent.API
dotnet restore
dotnet build
```

---

### Step 4: Configure the Frontend

The React frontend is located in the `Frontend` directory.

#### 1. Create the Environment File
Navigate to the `Frontend` folder and create a `.env` file (you can copy `.env.example`):

```bash
cd Frontend
cp .env.example .env
```

Ensure the `.env` file contains the correct backend API URL:

```env
VITE_API_BASE_URL=http://localhost:5225
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

#### 2. Install NPM Packages
```bash
npm install
```

---

### Step 5: Run Both Applications

#### 1. Start the Backend API (First):
**Using CLI:**
```bash
cd Backend/AutoJobAgent.API
dotnet run --launch-profile "http"
```
*Or in Microsoft Visual Studio:*
- Open `Backend/AutoJobAgent.sln`.
- Select `http` or `IIS Express` and press **F5**.

The backend will start and listen on **`http://localhost:5225`** and **`http://localhost:5000`**.  
Check that Swagger is working at: **[http://localhost:5225/](http://localhost:5225/)**.

#### 2. Start the Frontend App (In a second terminal):
```bash
cd Frontend
npm run dev
```

The frontend will start at **[http://localhost:3000](http://localhost:3000)**.

---

### Step 6: Log In and Verify the System

1. Open your browser and navigate to **[http://localhost:3000](http://localhost:3000)**.
2. Log into the **Admin Portal** at **[http://localhost:3000/admin/login](http://localhost:3000/admin/login)**:
   - **Email:** `admin@example.com`
   - **Password:** `Admin@123456`
3. You can also register a new candidate account via the user registration page.

---

## 🔧 Troubleshooting Common Setup Issues

| Problem | Cause | Solution |
| :--- | :--- | :--- |
| **Port 5225 or 3000 already in use** | Another process is holding the port. | Change the port in `launchSettings.json` (Backend) or `vite.config.ts` (Frontend), and sync `VITE_API_BASE_URL` in `.env`. |
| **CORS error in browser console** | Frontend origin blocked by API. | Verify that `Program.cs` has `app.UseCors("AllowAll")` and `appsettings.json` has `"Frontend": { "BaseUrl": "http://localhost:3000" }`. |
| **Cannot connect to database** | SQLite database file locked or permissions issue. | Ensure you have write permissions in `Backend/AutoJobAgent.API/`. The DB file is created automatically. |
| **Email verification failing** | Gmail credentials missing or 2FA blocked. | Use a Gmail [App Password](https://myaccount.google.com/apppasswords) in `appsettings.json` instead of your standard Gmail password. |
| **`dotnet` command not found** | .NET SDK is not in system PATH. | Restart your terminal after installing the .NET 10 SDK, or check your system environment variables. |
| **`npm` command not found** | Node.js is not in system PATH. | Restart your terminal after installing Node.js LTS. |

---

## 🧪 Running Automated Tests

Run the backend unit and integration test suite:

```bash
# From repository root
dotnet test Backend/tests/AutoJobAgent.Tests/AutoJobAgent.Tests.csproj
```

---

## 📋 Key Platform Capabilities

- **Automated Job Discovery:** Modular connectors polling Indeed, LinkedIn, Naukri, WorkIndia, Apna, and company careers.
- **AI Matching Engine:** Evaluates match percentages between candidate profiles and job requirements.
- **Smart Application System:** Tracks applications from submission through interviews and offers.
- **AI Career Roadmap & Salary Tools:** Career progression milestones and salary negotiation benchmark intelligence.
- **Job Preparation Hub:** Video courses, curated reading notes, interview question banks, and coding challenges.
- **Project Marketplace:** Developer ecosystem for buying, selling, and reviewing production code templates.
- **Interview Experience Hub:** Real candidate interview debriefs and company-specific question sets.
- **Support & Helpdesk:** Multi-category ticketing system for candidates and administrators.
