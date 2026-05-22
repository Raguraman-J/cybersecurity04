# SecureAuth MERN — Production-Ready Secure Portal

A highly secure, state-of-the-art authentication web application built using the MERN stack (MongoDB, Express, React, Node.js). 

This project incorporates senior-level architectural design patterns, comprehensive endpoint input sanitization, HTTP-only cookie session storage, and Time-Based One-Time Password (TOTP) Multi-Factor authentication.

---

## Table of Contents
1. [Security Architecture & Protections](#security-architecture--protections)
2. [Project Folder Tree](#project-folder-tree)
3. [Environment Configuration](#environment-configuration)
4. [Step-by-Step Setup Instructions](#step-by-step-setup-instructions)
5. [API Reference & Route Bindings](#api-reference--route-bindings)
6. [Manual & Automated Testing Instructions](#manual--automated-testing-instructions)
7. [Postman Collection Examples](#postman-collection-examples)

---

## Security Architecture & Protections

Every facet of the **SecureAuth MERN** application is engineered to resist common web vulnerabilities. Below is an exhaustive breakdown of the implemented security layers:

### 1. Password Hashing (`bcrypt` with 12 Salt Rounds)
* **Threat Mitigation**: Password theft and database breach exposures.
* **Implementation Details**: Passwords are never stored in plaintext. Mongoose uses a pre-save hook to hash user passphrases using `bcrypt` with `12` rounds of salt generation. This provides optimal resistance against brute-force and GPU hardware cracking attempts while preserving fast server response times. The database `password` field uses `select: false` so that standard queries do not pull the hash into server memory.

### 2. JWT Access & Refresh Token Rotation
* **Threat Mitigation**: Replay attacks, session hijacking, and stolen token credentials.
* **Implementation Details**: We implement a split-session model:
  - **Access Token**: Extremely short lifespan (`15 minutes`), used to authorize HTTP requests.
  - **Refresh Token**: Longer lifespan (`7 days`), used to transparently request a new Access Token.
  Upon hitting `/api/auth/refresh`, the server verifies the Refresh Token, invalidates the previous session tokens, and sends *rotated* versions of both access and refresh cookies, preventing long-term session extraction.

### 3. Cookies Security Flags (`HttpOnly`, `Secure`, `SameSite=Strict`)
* **Threat Mitigation**: Cross-Site Scripting (XSS) session extraction, and Cross-Site Request Forgery (CSRF).
* **Implementation Details**: Tokens are NOT stored in the browser's `localStorage` or `sessionStorage` where client scripts can read them. Instead, they are set via HTTP `Set-Cookie` headers:
  - `httpOnly: true`: Blocks JavaScript access via `document.cookie`, defeating XSS token theft.
  - `sameSite: 'strict'`: Instructs browsers to never append session cookies on cross-origin requests, completely mitigating CSRF attacks.
  - `secure: true`: Restricts cookie transportation solely over encrypted HTTPS connections (enabled dynamically for production).

### 4. Input Sanitization & SQL/NoSQL Injection Protection
* **Threat Mitigation**: NoSQL Injection attacks, arbitrary script execution, and malicious payloads.
* **Implementation Details**: 
  - Standard Mongoose Object Data Modeling (ODM) prevents plain raw query construction.
  - Every endpoint uses `express-validator` schema validators to explicitly whitelist body properties, reject non-conforming parameters, and run strict type checks (e.g. enforcing numerical 6-digit bounds on TOTP codes).
  - Explicit string fields are normalized and escaped via HTML entity conversions to prevent stored or reflected payloads.

### 5. Multi-Layer Rate Limiting
* **Threat Mitigation**: Brute-force credential stuffing, Denial of Service (DoS), and API abuse.
* **Implementation Details**: 
  - The sensitive `/api/auth/login` endpoint is wrapped with a strict rate limiter limiting an IP address to a maximum of `5 requests per 15 minutes`.
  - A global fallback rate limiter is established at `/api/` restricting overall endpoints to `100 requests per 15 minutes` to protect database bandwidth from scraping or flood attempts.

### 6. Secure HTTP Headers (`Helmet`)
* **Threat Mitigation**: Clickjacking, MIME-type sniffing, cross-site scripting, and structural data leakage.
* **Implementation Details**: Integrates Express `helmet` middleware which injects:
  - `X-Frame-Options: SAMEORIGIN` (stops clickjacking overlay maps).
  - `X-Content-Type-Options: nosniff` (stops browsers from executing files masquerading as script types).
  - Strict Content-Security-Policy (CSP) configurations restricting code injection domains.

### 7. Strict CORS Configuration
* **Threat Mitigation**: Cross-Origin resource theft and unauthorized external AJAX requests.
* **Implementation Details**: Rather than allowing wildcard domains (`*`), CORS config explicitly locks down traffic exclusively to the registered `process.env.FRONTEND_URL` (defaulting to the local Vite development instance `http://localhost:5173`) and specifically permits `credentials: true` to authorize cross-domain cookie verification.

### 8. Production-Grade Error Handling
* **Threat Mitigation**: System mapping and application architectural source leakage.
* **Implementation Details**: Our global `errorHandler` middleware intercepts uncaught runtime errors. In `development` mode, detailed stack traces are returned for diagnostic inspection. In `production` mode, stack details are completely omitted (`stack: null`), and clients receive a standardized, non-revealing `Internal Server Error` message.

---

## Project Folder Tree

```
Secure Login System/
│
├── backend/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection
│   │   └── jwt.js                # JWT configuration validation
│   ├── controllers/
│   │   └── authController.js     # Auth, session, and 2FA controller
│   ├── middleware/
│   │   ├── authMiddleware.js     # Authentication token guards
│   │   ├── errorMiddleware.js    # Security-safe global error catcher
│   │   └── validationMiddleware.js # Input sanitizers & validators
│   ├── models/
│   │   └── User.js               # Mongoose User schema with pre-save hooks
│   ├── routes/
│   │   └── authRoutes.js         # API route maps
│   ├── utils/
│   │   ├── emailService.js       # Welcome and security notification loggers
│   │   ├── generate2FA.js        # speakeasy TOTP and qrcode generators
│   │   └── tokenGenerator.js     # JWT cookie setters and destroyers
│   ├── .env                      # Server environment secrets
│   ├── package.json              # Server dependencies
│   └── server.js                 # Express entry point
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   └── authApi.js        # Axios instance configured with cookie interceptors
│   │   ├── components/
│   │   │   ├── FormInput.jsx     # Reusable animated input component
│   │   │   ├── Navbar.jsx        # Glassmorphic header navbar
│   │   │   └── ProtectedRoute.jsx # Route access control guard
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # Shared authentication state & actions provider
│   │   ├── hooks/
│   │   │   └── useAuth.js        # Context hook consumer
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx     # Dashboard with 2FA scanning & activation
│   │   │   ├── Login.jsx         # Sign-in panel (redirects to 2FA if active)
│   │   │   ├── Register.jsx      # Sign-up page with strict Zod constraints
│   │   │   └── Verify2FA.jsx     # Intermediary 2FA check screen
│   │   ├── App.jsx               # Client routes definition
│   │   ├── index.css             # Tailwind base & custom global styles
│   │   └── main.jsx              # React mounting root
│   ├── index.html                # Entry HTML with Outfit & Inter font assets
│   ├── postcss.config.js         # PostCSS configuration
│   ├── tailwind.config.js        # Tailwind extensions & custom gradients
│   ├── vite.config.js            # Vite configurations
│   └── package.json              # Client SPA dependencies
│
└── README.md                     # Documentation
```

---

## Environment Configuration

### Backend Environment (`backend/.env`)
Create a file named `.env` in the `backend/` directory and populate it with your specific values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/secureauth-mern
JWT_ACCESS_SECRET=your_custom_long_highly_secure_access_secret_key_string
JWT_REFRESH_SECRET=your_custom_long_highly_secure_refresh_secret_key_string
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
FRONTEND_URL=http://localhost:5173
```

---

## Step-by-Step Setup Instructions

### Prerequisites
* **Node.js**: Version 18.x or higher installed.
* **MongoDB**: A running local MongoDB instance (defaulting to port `27017`) or a MongoDB Atlas Cloud URI.

### Step 1: Install Backend Dependencies
Navigate to the `backend` directory and execute:
```bash
cd backend
npm install
```

### Step 2: Install Frontend Dependencies
Navigate to the `frontend` directory and execute:
```bash
cd ../frontend
npm install
```

### Step 3: Start the Backend Service
From the `backend` directory, start the server in development mode using `nodemon` (runs on `http://localhost:5000`):
```bash
cd ../backend
npm run dev
```

### Step 4: Start the Frontend Application
From the `frontend` directory, launch the Vite development server (runs on `http://localhost:5173`):
```bash
cd ../frontend
npm run dev
```

---

## API Reference & Route Bindings

All routes are prefixed with `/api/auth`.

| Route | Method | Access | Description | Payload Requirements |
| :--- | :--- | :--- | :--- | :--- |
| `/register` | POST | Public | Registers a new user | `name`, `email`, `password`, `confirmPassword` |
| `/login` | POST | Public | Validates credentials & issues tokens (or requests 2FA) | `email`, `password` |
| `/logout` | POST | Private | Clears HttpOnly session cookies | None (Cookie must be present) |
| `/refresh` | POST | Public | Rotates expired access/refresh sessions | None (Refresh cookie must be present) |
| `/me` | GET | Private | Fetches current user profile | None (Access cookie must be present) |
| `/enable-2fa`| POST | Private | Generates Speakeasy secret + returns QR code | None (Access cookie must be present) |
| `/verify-2fa`| POST | Public/Private | Validates TOTP token to activate 2FA or complete login | `token` (and optional `userId` for login path) |

---

## Manual & Automated Testing Instructions

### 1. Manual User Flow Verification (The Complete Golden Path)
1. **Sign Up**: Navigate to `http://localhost:5173/register`. Fill in your details. Test Zod constraint enforcement by entering mismatched passwords or passwords missing symbols.
2. **Standard Log In**: Log in at `http://localhost:5173/login`. You will be navigated directly to your `/dashboard`.
3. **Cookie Verification**: Open your browser's Developer Tools (F12) -> Application -> Cookies. Verify that `accessToken` and `refreshToken` cookies exist and have `HttpOnly` and `SameSite=Strict` flags set.
4. **2FA Activation**:
   - On the Dashboard, click **Enable Two-Factor (2FA)**.
   - Scan the rendered QR Code with Google Authenticator.
   - Enter the current 6-digit code in the verification input field and click **Confirm Code**.
   - The card will transition to a green state showing "2FA Active & Running".
5. **Session Verification**: Go back to your cookie tab, delete the short-lived `accessToken` cookie manually, and refresh the dashboard. Watch the Network console: notice an automated `/me` call returns `401 TOKEN_EXPIRED`, immediately triggers an automatic `/refresh` call, rotates the cookies silently, and re-renders the dashboard without asking you to sign in again!
6. **2FA Login Verification**:
   - Log out by clicking the **Sign Out** button.
   - Go to `/login` and submit your credentials.
   - The login page will capture the backend `requires2FA: true` response and redirect you to `/verify-2fa`, carrying your session reference securely.
   - Enter an incorrect 6-digit code and verify rejection.
   - Enter the valid 6-digit code from your app. You will successfully land back on the Dashboard!

---

## Postman Collection Examples

Import this JSON directly into Postman to test backend endpoints independently. It is pre-configured to handle cookie stores automatically.

```json
{
  "info": {
    "name": "SecureAuth MERN API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Register User",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"name\": \"John Doe\",\n  \"email\": \"john.doe@example.com\",\n  \"password\": \"SecurePass123!\",\n  \"confirmPassword\": \"SecurePass123!\"\n}"
        },
        "url": {
          "raw": "http://localhost:5000/api/auth/register",
          "protocol": "http",
          "host": [
            "localhost"
          ],
          "port": "5000",
          "path": [
            "api",
            "auth",
            "register"
          ]
        }
      }
    },
    {
      "name": "Login User",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"john.doe@example.com\",\n  \"password\": \"SecurePass123!\"\n}"
        },
        "url": {
          "raw": "http://localhost:5000/api/auth/login",
          "protocol": "http",
          "host": [
            "localhost"
          ],
          "port": "5000",
          "path": [
            "api",
            "auth",
            "login"
          ]
        }
      }
    },
    {
      "name": "Get Current Profile (Me)",
      "request": {
        "method": "GET",
        "header": [],
        "url": {
          "raw": "http://localhost:5000/api/auth/me",
          "protocol": "http",
          "host": [
            "localhost"
          ],
          "port": "5000",
          "path": [
            "api",
            "auth",
            "me"
          ]
        }
      }
    },
    {
      "name": "Trigger Silent Refresh",
      "request": {
        "method": "POST",
        "header": [],
        "url": {
          "raw": "http://localhost:5000/api/auth/refresh",
          "protocol": "http",
          "host": [
            "localhost"
          ],
          "port": "5000",
          "path": [
            "api",
            "auth",
            "refresh"
          ]
        }
      }
    },
    {
      "name": "Initialize 2FA Enrollment",
      "request": {
        "method": "POST",
        "header": [],
        "url": {
          "raw": "http://localhost:5000/api/auth/enable-2fa",
          "protocol": "http",
          "host": [
            "localhost"
          ],
          "port": "5000",
          "path": [
            "api",
            "auth",
            "enable-2fa"
          ]
        }
      }
    },
    {
      "name": "Verify 2FA Token (Enrollment Path)",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"token\": \"123456\"\n}"
        },
        "url": {
          "raw": "http://localhost:5000/api/auth/verify-2fa",
          "protocol": "http",
          "host": [
            "localhost"
          ],
          "port": "5000",
          "path": [
            "api",
            "auth",
            "verify-2fa"
          ]
        }
      }
    },
    {
      "name": "Verify 2FA Token (Login Path)",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"userId\": \"replace_with_user_id_returned_from_login\",\n  \"token\": \"123456\"\n}"
        },
        "url": {
          "raw": "http://localhost:5000/api/auth/verify-2fa",
          "protocol": "http",
          "host": [
            "localhost"
          ],
          "port": "5000",
          "path": [
            "api",
            "auth",
            "verify-2fa"
          ]
        }
      }
    },
    {
      "name": "Logout Session",
      "request": {
        "method": "POST",
        "header": [],
        "url": {
          "raw": "http://localhost:5000/api/auth/logout",
          "protocol": "http",
          "host": [
            "localhost"
          ],
          "port": "5000",
          "path": [
            "api",
            "auth",
            "logout"
          ]
        }
      }
    }
  ]
}
```
