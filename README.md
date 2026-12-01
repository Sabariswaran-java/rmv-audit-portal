# Ledgerline — audit & statutory portal

A Next.js App Router portal and Spring Boot 3 REST API for a PostgreSQL-backed service catalog, statutory reference library, indicative tax calculators, compliance snapshot, and encrypted inquiry capture.

## Requirements

- Node.js 20+
- Java 21
- Maven 3.9+
- Docker Desktop (or a PostgreSQL 16 instance)

## Start the database

```powershell
docker compose up -d postgres
```

The API applies the database schema and seeds 128 navigation nodes across all eight directory categories, 154 statutory references, HSN headings, service offerings, tax-rate examples, and compliance metrics on startup. Resources, service cards, navigation, dashboard metrics, and inquiry service options are fetched from the API; the browser no longer bundles statutory or menu catalogs. Tax law, section numbering, and thresholds are period-specific; the library distinguishes legacy Income-tax Act, 1961 references from the Income-tax Act, 2025 reference and is not a substitute for checking current law and transition rules.

## Start the API

Generate a stable 256-bit Base64 encryption key and keep it in your secret manager. The key must remain unchanged to preserve access to encrypted inquiry data:

```powershell
$env:INQUIRY_ENCRYPTION_KEY = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

In production, terminate HTTPS at the application or a trusted reverse proxy and inject the key through your deployment secret store. Inquiry names, email addresses, organisations, and message bodies are encrypted with AES-256-GCM before database persistence. The service and inquiry ID are recorded in the notification audit trail; no inquiry content is logged.

```powershell
cd backend
mvn spring-boot:run
```

Defaults connect to `jdbc:postgresql://localhost:5432/ledgerline` with local development credentials. Override `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `PORT`, and `PORTAL_ALLOWED_ORIGIN` for other environments.

API endpoints:

- `GET /api/v1/services`
- `GET /api/v1/navigation/tree`
- `GET /api/v1/resources/search?query=44AB` (statutory resources, TDS/TCS, depreciation schedules, HSN codes)
- `GET /api/v1/resources/detail?category=acts&slug=income-tax-act`
- `GET /api/v1/compliance/snapshot`
- `GET /api/v1/rates` (GST, TDS, and audit-threshold catalog)
- `GET /api/v1/rates/tds`
- `GET /api/v1/rates/tcs`
- `GET /api/v1/rates/gst`
- `GET /api/v1/rates/depreciation`
- `GET /api/v1/rates/audit-thresholds`
- `GET /api/v1/rates/interest/delay`
- `GET /api/v1/rates/interest/refund`
- `POST /api/v1/inquiries`
- `POST /api/v1/calculations/logs`

The public inquiry endpoint validates input, saves the encrypted inquiry and its notification audit record in one transaction. AES-GCM encryption keys are required at API startup; configure a stable production secret before deployment and retain it securely to preserve access to encrypted records. Calculation logs intentionally contain only a calculator name and result label; do not send financial inputs or personal data.

## Start the web app

From the project root:

```powershell
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_BASE_URL` when the API is hosted somewhere other than `http://localhost:8080`.
Statutory detail URLs use `/resources/[category]/[slug]` and resolve their content through the API.

The footer reads optional public firm details from the Next.js server environment:
`RMV_CONTACT_OFFICE_NAME`, `RMV_CONTACT_OFFICE_ADDRESS`, `RMV_CONTACT_OFFICE_CITY_REGION`,
`RMV_CONTACT_EMAIL`, `RMV_CONTACT_PHONE`, `RMV_CONTACT_ADVISORY_HOURS`,
`RMV_CONTACT_TIME_ZONE`, `RMV_CONTACT_MAP_URL`, `RMV_CONTACT_TWITTER_URL`,
`RMV_CONTACT_FACEBOOK_URL`, `RMV_CONTACT_INSTAGRAM_URL`, and `RMV_CONTACT_WHATSAPP_URL`.
Social URLs must use HTTPS and the corresponding official platform host. Leave unspecified values
blank; contact details use request-based fallbacks, while social icons link to the official platform
home pages until firm profile URLs are configured.

## Notes

Calculator outputs are indicative screening estimates, not tax or legal advice. Laws, thresholds, rates, due dates, and state-specific rules can change; confirm current rules and the facts of each case with a qualified professional. The reference library is a navigation aid, not a substitute for official legislation or notifications. Search responses are cached for up to one minute; the compliance snapshot refreshes every 30 seconds in the browser.
