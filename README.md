# AI-Powered MERN CRM System

A full-stack, enterprise-grade Customer Relationship Management (CRM) platform powered by the MERN stack (MongoDB, Express.js, React, Node.js) and Google Gemini AI.

---

## 🏗️ Project Architecture

```
AI CRM/
├── backend/                  # Production-ready Node.js/Express API
│   ├── src/                  # Application code (controllers, models, services, routes)
│   ├── tests/                # Automated Vitest/Supertest test suite
│   ├── seed.js               # Database seed script for initial demo data
│   ├── .env.example          # Sample environment configuration
│   ├── package.json
│   └── README.md             # Detailed backend documentation & API specifications
│
└── frontend/
    └── AICRMDashboard/       # Modern React 19 + Tailwind CSS CRM interface
        ├── src/              # Pages (Leads, Pipeline, Contacts, Tasks, Notes, Dashboard)
        ├── package.json
        └── vite.config.js
```

---

## ⚡ Quick Start Guide

### 1. Backend Setup
1. Open a terminal in the `backend/` directory:
   ```bash
   cd backend
   npm install
   ```
2. Verify your `.env` configuration (see `backend/.env.example`):
   ```env
   PORT=8000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret_key
   JWT_EXPIRES_IN=7d
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```
3. Run the automated tests to verify API endpoints:
   ```bash
   npm test
   ```
4. Start the backend server:
   ```bash
   npm run dev
   ```
   - API will be accessible at: `http://localhost:8000/api`
   - Interactive Swagger API docs: `http://localhost:8000/api-docs`

---

### 2. Frontend Setup
1. In another terminal, navigate to the frontend directory:
   ```bash
   cd frontend/AICRMDashboard
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## 🔐 Demo Credentials

When using the application, you can register a new account or sign in with the preconfigured demo account:
- **Email:** `alex@timetoprogram.com`
- **Password:** `Test@1234`
"# AI-CRM-Application" 
