# Preplate

Preplate helps a kitchen answer a question before lunch and dinner each day. How many paid meals should we cook?

## Charminar Biryani Point, Jabalpur

Rohit Yengantiwar built Preplate as a solo project at IIIT Jabalpur. Muhammad Bhai, the owner of Charminar Biryani Point, used to spend about two hours a day checking individual WhatsApp orders and chasing payment screenshots. Cancellations after cooking left the kitchen with food it had already paid to prepare.

The owner reported using Preplate in daily service to see confirmed counts before cooking and avoid chasing individual chats. This repository includes a local demonstration of that workflow. The prices, phone numbers, photos, pickup points and meal times are examples. The Razorpay integration in this revision requires separate setup and testing.

## From preorder to pickup

1. A customer selects one restaurant, pickup point, service date and lunch or dinner slot. The server checks the cutoff in India Standard Time and reserves capacity at cart checkout.
2. At a prepaid kitchen, the reservation lasts ten minutes or until cutoff, whichever comes first. Only a verified payment capture confirms the order and releases the customer’s pickup PIN.
3. The owner opens **Kitchen dashboard** and selects the service date. Each slot shows paid orders, unpaid reservations and a prep list by dish. Two biryanis in one order count as one paid order and two portions. Cash orders remain separate.
4. The kitchen marks tickets as cooking, dispatched and ready for collection. The customer shows the four-digit PIN at pickup. Staff enter it to complete handoff.

Django REST Framework handles checkout and payment events. PostgreSQL stores orders, Redis backs Channels and Celery, and Next.js renders the customer and merchant views. WebSockets update both sides after commit. Periodic refresh covers interrupted connections.

## Try the workflow locally

Follow the setup instructions below. Use two separate browser profiles to keep the customer and kitchen sessions independent.

| Role | Local phone | Where to go |
| --- | --- | --- |
| Customer | `9999990002` | [Restaurants](http://localhost:3000/restaurants) |
| Restaurant owner | `9999990001` | [Kitchen dashboard](http://localhost:3000/restaurant) |
| Platform admin | `9999990000` | [Platform dashboard](http://localhost:3000/admin) |

Use local OTP `123456`. Choose Charminar Biryani Point, add meals, select a pickup point and check out. From **My orders**, select **Pay online** and **Simulate payment**. The local simulator is available only with local debug settings and no Razorpay key ID. No funds move. Select the same date on the kitchen dashboard. The demo defaults to tomorrow for customer pickup.

## 💻 Getting Started

Use Python 3.12+ and Node.js 22+ with npm. Local development uses SQLite, an in-memory channel layer and synchronous tasks.

### Backend

Create and activate a virtual environment in the backend directory. Set the local settings module before starting Uvicorn.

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

From the backend directory, run `python manage.py test --settings=config.settings.test` and `python manage.py makemigrations --check --dry-run`. From the frontend directory, run `npm test`, `npm run lint` and `npm run build`.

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
| `RAZORPAY_KEY_ID` | Checkout key for the merchant collecting payment |
| `RAZORPAY_KEY_SECRET` | Server-side credential for creating gateway orders |
| `RAZORPAY_WEBHOOK_SECRET` | Separate secret for authenticating capture notifications |

The gateway must return a successful HTTP response only after accepting the SMS. Missing delivery configuration returns HTTP 503. Keep credentials out of Git and frontend variables. Review existing admin accounts before rollout because earlier versions accepted roles from clients.

Run migrations before starting `uvicorn config.asgi:application` behind an HTTPS proxy with WebSocket forwarding. Run `celery -A config worker -l info` separately for notifications.


### Enable prepaid service

This integration uses one merchant account per deployment. Existing restaurants keep their cash workflow. Enable **Prepaid only** in Django Admin only for the restaurant receiving the configured account’s payments. Apply the migrations first. Never run the demo seed against a live database.

Configure [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) in test mode and subscribe to `payment.captured` at `https://<backend-host>/api/v1/payments/webhook/`. Configure capture in the merchant account. Set the [webhook signing secret](https://razorpay.com/docs/webhooks/validate-test/) separately from the API secret. Verify the complete flow with test credentials before using live keys.

The backend checks the signature, gateway order, amount, currency and captured status. Retrying a capture with the same payment ID is safe. The kitchen counts confirmations received before the deadline. A capture received after expiry or cancellation appears under refund review with its payment reference. Reconcile and issue refunds in the merchant’s Razorpay dashboard. Refunds are manual.

## Author

[Rohit Yengantiwar](https://github.com/rohit1239-tech)
