# Local Service Finder (MERN Stack)

A modern, full-stack **Local Service Finder Web Application** connecting customers with verified nearby service professionals — including electricians, plumbers, carpenters, AC technicians, painters, cleaners, appliance repair specialists, mechanics, and pest control professionals.

---

## Features

### Customer Features
- **Location-Based Discovery**: Browser geolocation with manual city/area fallback and radius filtering (`2dsphere` GeoJSON queries).
- **Service Search & Filtering**: Filter by category, price, minimum rating, distance, and sort by rating, price, distance, or newest.
- **Provider Profiles**: View bio, skills, experience, hourly rates, availability schedule, and verified customer reviews.
- **Booking Workflow**: Select date & time slot, add service address & problem description, track live status, and cancel bookings.
- **Payments**: Razorpay checkout with backend HMAC-SHA256 signature verification (plus explicit dev-fallback mode when Razorpay keys are not set).
- **Real-Time Chat & Notifications**: Socket.IO powered customer-provider messaging and live booking/payment alerts.
- **Customer Dashboard**: Track total, active, completed, and cancelled bookings, manage favorites, and edit profile.

### Service Provider Features
- **Provider Onboarding**: Register with business details, skills, service radius, and verification documents.
- **Admin-Controlled Verification**: Providers must be approved by an admin before publishing services.
- **Service Management**: Create, update, and delete services with custom pricing and duration.
- **Booking Management**: Accept, reject, start (`In Progress`), and mark services `Completed`.
- **Earnings & Reviews**: View net payouts (after configurable platform commission) and customer reviews.

### Admin Features
- **Admin Dashboard**: Platform-wide metrics (customers, providers, pending approvals, services, bookings, revenue).
- **Provider Verification**: Approve, reject, or suspend service providers.
- **User & Category Management**: Suspend/activate users and manage service categories.
- **Review Moderation & Reports**: Moderate reviews and inspect category/provider performance reports.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Socket.IO Client, React Hot Toast
- **Backend**: Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Socket.IO, Helmet, Express Rate Limit, Express Validator, Multer
- **Database**: MongoDB with `2dsphere` geospatial indexes (with `mongodb-memory-server` fallback for local dev/testing when `mongod` is not installed)
- **Integrations**: Google Maps Geocoding API, Cloudinary, Razorpay, Nodemailer (with safe dev-mode fallbacks)

---

## Installation & Setup

### 1. Install Dependencies

From the project root:

```bash
npm run install:all
```

Or individually:

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 2. Environment Variables

Copy `.env.example` to `.env` in both `backend/` and `frontend/`:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key `backend/.env` variables:
- `PORT=5000`
- `NODE_ENV=development`
- `CLIENT_URL=http://localhost:5173`
- `MONGODB_URI=mongodb://127.0.0.1:27017/local_service_finder`
- `USE_MEMORY_DB=false` (set to `true` if you don't have a local MongoDB server running)
- `JWT_SECRET=your_secure_secret`
- `PLATFORM_COMMISSION_PERCENT=10`
- Optional integrations: `GOOGLE_MAPS_API_KEY`, `CLOUDINARY_*`, `RAZORPAY_*`, `SMTP_*`

### 3. Seed Demo Data

```bash
npm run seed
```

### 4. Run the Application

Run both backend and frontend concurrently from the root:

```bash
npm run dev
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api`
- **Health Check**: `http://localhost:5000/api/health`

---

## Demo Login Credentials (after running `npm run seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@localservicefinder.com` | `AdminPassword123!` |
| **Customer** | `customer@demo.com` | `CustomerPassword123!` |
| **Provider (Electrician)** | `rajesh.electric@demo.com` | `ProviderPassword123!` |
| **Provider (Plumber)** | `suresh.plumb@demo.com` | `ProviderPassword123!` |

---

## Running Tests

```bash
npm test
```

This runs the Jest + Supertest integration suite (`auth`, `user`, `provider`, `service`, `booking`, `payment`) against an isolated `mongodb-memory-server` instance.

---

## Documentation

Detailed documentation is available in the `docs/` directory:
- [Project Overview](docs/project-overview.md)
- [Requirements](docs/requirements.md)
- [System Architecture](docs/system-architecture.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
- [Installation Guide](docs/installation-guide.md)
- [User Guide](docs/user-guide.md)
