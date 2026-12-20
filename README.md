# 🍽️ Preplate – Real-Time Food Ordering & Management Platform

Preplate is a full-stack food ordering and management platform designed to streamline order processing, scheduling, authentication, and real-time order tracking.

Built using **Django, PostgreSQL, Redis, Celery, and Next.js**, the application uses a modular monolith architecture with asynchronous task execution and real-time communication.

## 🚀 Key Features

- **OTP-Based Authentication:** Secure user authentication using OTP verification.
- **Role-Based Access Control (RBAC):** Role-based permissions to control access to different application functionalities.
- **Order Management:** Complete order lifecycle management with a structured state machine.
- **PIN-Based Order Verification:** PIN verification to validate order-related operations and eliminate manual screenshot-based payment checks.
- **Scheduled Orders:** Supports 40+ concurrent scheduled orders per day through reliable queue-based task execution.
- **Real-Time Order Tracking:** Uses Django Channels and WebSockets to provide instant order status updates.
- **Asynchronous Task Processing:** Celery and Redis handle background and scheduled tasks.
- **Centralized Caching:** Redis supports efficient caching and real-time communication infrastructure.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React.js |
| Backend | Python, Django |
| Database | PostgreSQL |
| Caching | Redis |
| Message Broker | Redis |
| Task Queue | Celery |
| Real-Time Communication | Django Channels, WebSockets |
| Authentication | OTP, RBAC |
| Version Control | Git, GitHub |

## 🏗️ Architecture

Preplate follows a **Modular Monolith Architecture**, keeping related business logic organized into independent modules while maintaining a unified backend application.

### High-Level Architecture

```text
              ┌──────────────────┐
              │    Next.js       │
              │    Frontend      │
              └────────┬─────────┘
                       │
                HTTP / WebSocket
                       │
              ┌────────▼─────────┐
              │     Django       │
              │   Backend API    │
              └────────┬─────────┘
                       │
          ┌────────────┼─────────────┐
          │            │             │
     ┌────▼────┐  ┌────▼────┐  ┌─────▼─────┐
     │PostgreSQL│  │  Redis  │  │  Django   │
     │ Database │  │  Cache  │  │ Channels  │
     └─────────┘  └─────────┘  └───────────┘
                       │
                ┌──────▼──────┐
                │   Celery    │
                │   Workers   │
                └──────┬──────┘
                       │
                ┌──────▼──────┐
                │  Redis      │
                │Message Broker│
                └─────────────┘
```

## ⚙️ Core Technical Implementations

### 1. Scheduled Order Processing
- Implemented asynchronous task execution using Celery and Redis.
- Supports 40+ concurrent scheduled orders per day.
- Uses background workers to execute scheduled operations without blocking API requests.

### 2. Authentication & Authorization
- Implemented OTP-based user authentication.
- Integrated Role-Based Access Control (RBAC).
- Added PIN-based verification for order-related operations.

### 3. Order Lifecycle Management
- Designed an order lifecycle state machine to manage order transitions.
- Ensures structured order processing and verification.
- Reduces dependency on manual screenshot-based payment verification.

### 4. Real-Time Order Tracking
- Integrated Django Channels and WebSockets.
- Streams order status changes to signed-in customers and falls back to polling if disconnected.
- Reduced manual coordination effort by approximately 2+ hours per day.

## 📁 Project Structure

```text
preplate/
│
├── backend/
│   └── Django backend application
│
├── frontend/
│   └── Next.js frontend application
│
├── docs/
│   └── Project documentation
│
├── .gitignore
├── AGENTS.md
└── README.md
```

## 💻 Getting Started

Use Python 3.12+ and Node.js 22+ with npm. Local development uses SQLite, an in-memory channel layer and synchronous tasks.

### Backend

Run these commands in the backend directory after creating and activating a virtual environment.

```sh
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python -m uvicorn config.asgi:application --reload
```

For local Uvicorn, set `DJANGO_SETTINGS_MODULE=config.settings.local` in your shell before starting the server. PowerShell users can run `$env:DJANGO_SETTINGS_MODULE="config.settings.local"`. On macOS and Linux, run `export DJANGO_SETTINGS_MODULE=config.settings.local`. The management commands default to local settings. The local database is `backend/local.sqlite3`.

Run `seed_demo` only on a local development database. It provisions the demo customer, restaurant manager and platform administrator. The local OTP is `123456`. New sign-ups receive customer access. Administrators must be provisioned separately.

### Frontend

In a second terminal, run these commands from the frontend directory.

```sh
npm ci
npm run dev
```

Open [Preplate](http://localhost:3000). The development client uses the local API at port 8000. To target another server, set `NEXT_PUBLIC_API_BASE_URL` including the `/api/v1` suffix. The WebSocket URL is derived from it unless `NEXT_PUBLIC_WS_BASE_URL` is set. Configure both before building for deployment.

### Verification

From the backend directory, run `python manage.py test --settings=config.settings.test` and `python manage.py makemigrations --check --dry-run`. From the frontend directory, run `npm run lint` and `npm run build`.

### Production configuration

Use `DJANGO_SETTINGS_MODULE=config.settings.prod` and set the following values through the hosting provider.

| Setting | Use |
| --- | --- |
| `SECRET_KEY` | Unique secret for production |
| `ALLOWED_HOSTS` | Comma-separated backend hostnames |
| `CORS_ALLOWED_ORIGINS` | Comma-separated frontend origins with scheme and no trailing slash |
| `DATABASE_URL` | PostgreSQL connection URL for persistent data. Without it, Django uses db.sqlite3. |
| `REDIS_URL` | Shared cache, WebSocket channel layer and Celery broker |
| `OTP_SMS_URL` | HTTPS gateway accepting a JSON POST with phone and otp fields |
| `OTP_SMS_TOKEN` | Bearer token for the SMS gateway |

The gateway must return a successful HTTP response only after accepting the SMS. Missing delivery configuration returns HTTP 503. Keep credentials out of Git and frontend variables. Review existing admin accounts before rollout because earlier versions accepted roles from clients.

Run migrations before starting `uvicorn config.asgi:application` behind an HTTPS proxy with WebSocket forwarding. Run `celery -A config worker -l info` separately for notifications.

## 📈 Project Impact

- Architected a modular monolith backend handling **40+ concurrent scheduled orders/day**.
- Implemented OTP authentication, RBAC, and PIN-based verification.
- Built real-time order tracking using Django Channels and WebSockets.
- Reduced manual order coordination effort by **2+ hours/day**.
- Implemented asynchronous background processing using Celery and Redis.

## 👨‍💻 Author

**Rohit Yengantiwar**

- GitHub: [@rohit1239-tech](https://github.com/rohit1239-tech)

---

⭐ If you find this project interesting, consider giving the repository a star!
