# TTP CRM — Secure Node.js / Express Backend

A secure, modular, production-oriented Node.js/Express RESTful backend for the TTP AI CRM application. Built with ES modules, MongoDB (Mongoose), JWT authentication, multi-tenant owner isolation, Google Gemini AI integration, and full OpenAPI/Swagger documentation.

---

## 🚀 Features

- **Authentication & Security:**
  - Password hashing with `bcryptjs` and pre-save Mongoose hook.
  - Signed JWT tokens with configurable expiration (`7d`).
  - Strict multi-tenant owner scoping on all CRM resources.
  - Security headers via `helmet`.
  - Rate limiting with `express-rate-limit` for brute-force defense.
  - Express JSON parsing with size limits and robust input validation.
  - Safe error handling preventing internal leakage or stack traces in production.
- **Lead & Pipeline Management:**
  - Complete CRUD for sales opportunities.
  - Filter by stage, priority, source, date ranges, and text search across company, contact, email, phone, and tags.
  - Drag-and-drop Kanban reordering (`PATCH /api/v1/leads/reorder`) with multi-tenant verification.
- **Contacts, Notes & Tasks:**
  - Owner-scoped CRUD for contacts and contextual notes.
  - Task lifecycle management: automatic `completedAt` timestamp assignment upon completion and reset on reopen.
- **Gemini AI Integration:**
  - Powered by official Google Gen AI SDK (`@google/genai`).
  - Structured JSON output with schema enforcement.
  - AI Lead Summary & Risk Score caching (`POST /api/v1/ai/lead-summary`).
  - Smart sales email generation (`POST /api/v1/ai/generate-email`).
  - Pipeline health analysis and recommendations (`POST /api/v1/ai/sales-insights`).
  - Real-time connection status monitoring (`GET /api/v1/ai/status`).
- **Dashboard Analytics:**
  - Aggregated KPI metrics (Total leads, pipeline value, won revenue, win/conversion rate, open & overdue tasks).
  - 6-month historical engagement trend.
  - Stage-by-stage pipeline distribution.
- **Interactive Documentation:**
  - Swagger UI documentation available at `/api-docs`.

---

## 🛠️ Tech Stack

- **Runtime:** Node.js (v18+) with ES Modules (`"type": "module"`)
- **Framework:** Express.js 4.x
- **Database:** MongoDB & Mongoose 8.x
- **Security:** Helmet, CORS, Bcryptjs, JSONWebToken, Express Rate Limit
- **AI Integration:** Google Gen AI SDK (`@google/genai`)
- **Documentation:** Swagger UI (`swagger-ui-express`)
- **Testing:** Vitest & Supertest with in-memory MongoDB

---

## 📂 Project Structure

```
backend/
├── src/
│   ├── app.js                   # Express application setup & middleware
│   ├── server.js                # Server entry point & graceful shutdown
│   ├── config/
│   │   ├── db.js                # MongoDB connection handler
│   │   ├── env.js               # Environment variables validator
│   │   └── swagger.js           # OpenAPI / Swagger definition
│   ├── controllers/
│   │   ├── auth.controller.js   # Registration, login, profile
│   │   ├── lead.controller.js   # Leads CRUD, search & Kanban reordering
│   │   ├── contact.controller.js# Contacts management
│   │   ├── note.controller.js   # Notes & pin toggling
│   │   ├── task.controller.js   # Tasks & completion lifecycle
│   │   ├── ai.controller.js     # Gemini lead analysis, email & insights
│   │   └── overview.controller.js# Dashboard statistics
│   ├── models/
│   │   ├── User.js              # User schema with bcrypt hooks
│   │   ├── Lead.js              # Lead schema with Kanban & AI caching
│   │   ├── Contact.js           # Contact schema
│   │   ├── Note.js              # Note schema with pinned state
│   │   └── Task.js              # Task schema with completedAt logic
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── lead.routes.js
│   │   ├── contact.routes.js
│   │   ├── note.routes.js
│   │   ├── task.routes.js
│   │   ├── ai.routes.js
│   │   └── overview.routes.js
│   ├── middleware/
│   │   ├── auth.middleware.js   # Bearer JWT verification (protect)
│   │   ├── error.middleware.js  # Global error & 404 handler
│   │   ├── validate.middleware.js# express-validator handler
│   │   └── rateLimit.middleware.js# Auth & API rate limiters
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── ai.service.js        # Gemini SDK structured output
│   │   └── overview.service.js  # Pipeline & dashboard aggregations
│   └── utils/
│       ├── asyncHandler.js      # Async controller wrapper
│       ├── ApiError.js          # Custom error class
│       ├── ApiResponse.js       # Standardized response helper
│       └── generateToken.js     # JWT token signer
├── tests/                       # Comprehensive Vitest test suite
│   ├── setup.js                 # In-memory MongoDB test harness
│   ├── auth.test.js
│   ├── lead.test.js
│   ├── task.test.js
│   ├── overview.test.js
│   └── ai.test.js
├── seed.js                      # Database seed script with demo user
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Environment Variables

Create a `.env` file in the `backend/` directory based on `.env.example`:

```env
PORT=8000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/crm_database
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=your_google_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

> **Important (MongoDB Atlas IP Access Whitelist):**
> If using MongoDB Atlas, verify that your client IP (or `0.0.0.0/0` for development access) is added to your MongoDB Atlas Project under **Network Access -> IP Access List**.

---

## 📦 Getting Started

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Seed the Database
Populates the database with the initial demo account (`alex@timetoprogram.com` / `Test@1234`) along with sample leads, contacts, notes, and tasks:
```bash
npm run seed
```

### 3. Start the Backend Server
```bash
# Development mode with hot-reloading:
npm run dev

# Production mode:
npm start
```
The server will start at `http://localhost:8000`.
Interactive Swagger API documentation is available at `http://localhost:8000/api-docs`.

---

## 🧪 Automated Testing

Run the automated test suite powered by Vitest, Supertest, and in-memory MongoDB:
```bash
npm test
```
The test suite validates:
- User registration, duplicate prevention, password encryption, login, profile updates, and JWT security.
- Strict multi-tenant isolation across all CRM resources.
- Lead CRUD, filtering, searching, and drag-and-drop Kanban reordering.
- Task status transitions and `completedAt` business rules.
- Dashboard analytics and pipeline metrics aggregations.
- Google Gemini structured responses, schema validation, and database caching.

---

## 🔌 Frontend Integration

The frontend (`frontend/AICRMDashboard`) connects directly to this backend:
1. `frontend/AICRMDashboard/.env` defines:
   ```env
   VITE_API_URL=http://localhost:8000/api
   ```
2. The frontend API client automatically passes `Authorization: Bearer <token>` stored in `localStorage` (`ttp_crm_token`).
3. Run the frontend application:
   ```bash
   cd frontend/AICRMDashboard
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.
