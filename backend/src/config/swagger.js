export const swaggerDocument = {
  openapi: "3.0.0",
  info: {
    title: "TTP CRM REST API Documentation",
    version: "1.0.0",
    description:
      "Secure, modular, production-oriented RESTful API for TTP CRM with MongoDB, JWT Authentication, and Google Gemini AI integration.",
  },
  servers: [
    {
      url: "http://localhost:8000/api",
      description: "Development API (v1 / default)",
    },
    {
      url: "http://localhost:8000/api/v1",
      description: "API Version 1",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Enter your JWT token obtained from /auth/login or /auth/register",
      },
    },
    schemas: {
      User: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string" },
          email: { type: "string" },
          company: { type: "string" },
          avatar: { type: "string" },
          role: { type: "string", enum: ["user", "admin", "owner"] },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      Lead: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string" },
          company: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          status: {
            type: "string",
            enum: ["New", "Qualified", "Proposal", "Won", "Lost"],
          },
          priority: {
            type: "string",
            enum: ["Low", "Medium", "High"],
          },
          source: { type: "string" },
          value: { type: "number" },
          dealValue: { type: "number" },
          expectedCloseDate: { type: "string", format: "date" },
          order: { type: "number" },
          notes: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
          aiSummary: { type: "string" },
          aiRiskScore: { type: "number" },
          nextBestAction: { type: "string" },
        },
      },
      Contact: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string" },
          title: { type: "string" },
          company: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
          favorite: { type: "boolean" },
          notes: { type: "string" },
        },
      },
      Note: {
        type: "object",
        properties: {
          _id: { type: "string" },
          content: { type: "string" },
          pinned: { type: "boolean" },
          lead: { type: "object" },
          contact: { type: "object" },
        },
      },
      Task: {
        type: "object",
        properties: {
          _id: { type: "string" },
          title: { type: "string" },
          description: { type: "string" },
          status: {
            type: "string",
            enum: ["Pending", "In Progress", "Completed"],
          },
          priority: {
            type: "string",
            enum: ["Low", "Medium", "High"],
          },
          dueDate: { type: "string", format: "date-time" },
          completedAt: { type: "string", format: "date-time" },
          relatedLead: { type: "object" },
          relatedContact: { type: "object" },
        },
      },
    },
  },
  paths: {
    "/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a new user",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "Alex Carter" },
                  email: { type: "string", example: "alex@timetoprogram.com" },
                  password: { type: "string", example: "Test@1234" },
                  company: { type: "string", example: "Time To Program" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "User registered successfully" },
          400: { description: "Validation error" },
          409: { description: "Email already registered" },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Sign in with email and password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", example: "alex@timetoprogram.com" },
                  password: { type: "string", example: "Test@1234" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Login successful" },
          401: { description: "Invalid credentials" },
        },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Authentication"],
        summary: "Get current authenticated user",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Current user profile" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/auth/profile": {
      put: {
        tags: ["Authentication"],
        summary: "Update current user profile or password",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Profile updated" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/leads": {
      get: {
        tags: ["Leads"],
        summary: "List all leads for authenticated user",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "status", in: "query", schema: { type: "string" } },
          { name: "priority", in: "query", schema: { type: "string" } },
          { name: "source", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "page", in: "query", schema: { type: "integer" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
        ],
        responses: {
          200: { description: "List of leads" },
        },
      },
      post: {
        tags: ["Leads"],
        summary: "Create a new lead",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Lead" },
            },
          },
        },
        responses: {
          201: { description: "Lead created" },
        },
      },
    },
    "/leads/reorder": {
      patch: {
        tags: ["Leads"],
        summary: "Reorder leads for Kanban pipeline",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  updates: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        status: { type: "string" },
                        order: { type: "number" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Pipeline updated" },
        },
      },
    },
    "/contacts": {
      get: {
        tags: ["Contacts"],
        summary: "List all contacts for authenticated user",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "List of contacts" },
        },
      },
      post: {
        tags: ["Contacts"],
        summary: "Create a new contact",
        security: [{ bearerAuth: [] }],
        responses: {
          201: { description: "Contact created" },
        },
      },
    },
    "/notes": {
      get: {
        tags: ["Notes"],
        summary: "List all notes",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "List of notes" },
        },
      },
      post: {
        tags: ["Notes"],
        summary: "Create note",
        security: [{ bearerAuth: [] }],
        responses: {
          201: { description: "Note created" },
        },
      },
    },
    "/tasks": {
      get: {
        tags: ["Tasks"],
        summary: "List all tasks",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "List of tasks" },
        },
      },
      post: {
        tags: ["Tasks"],
        summary: "Create task",
        security: [{ bearerAuth: [] }],
        responses: {
          201: { description: "Task created" },
        },
      },
    },
    "/overview": {
      get: {
        tags: ["Analytics"],
        summary: "Get aggregate dashboard metrics and pipeline stats",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Dashboard overview" },
        },
      },
    },
    "/ai/status": {
      get: {
        tags: ["AI"],
        summary: "Get AI integration status and active model",
        responses: {
          200: { description: "AI status" },
        },
      },
    },
    "/ai/lead-summary": {
      post: {
        tags: ["AI"],
        summary: "Generate AI lead summary and risk score",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  leadId: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "AI lead analysis" },
        },
      },
    },
    "/ai/generate-email": {
      post: {
        tags: ["AI"],
        summary: "Draft personalized sales email with Gemini",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Generated email" },
        },
      },
    },
    "/ai/sales-insights": {
      get: {
        tags: ["AI"],
        summary: "Generate sales pipeline insights with Gemini",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Pipeline insights" },
        },
      },
    },
  },
};
