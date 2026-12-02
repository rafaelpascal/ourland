# Ourland

React/Vite frontend with a NestJS/PostgreSQL API. The registration form submits to `POST /api/registrations`; the landing page contact form submits to `POST /api/contact-messages`. Both are saved to PostgreSQL and return a reference UUID.

## Local development

Use Node.js 20.19+ and PostgreSQL. Install dependencies from the project root:

```powershell
npm install
npm install --prefix backend
```

The local `backend/.env` has been configured with the supplied database settings and is ignored by Git. For a fresh checkout, copy `backend/.env.example` to `backend/.env` and set your credentials. PostgreSQL must be running and the `ourland-api` database must exist. If needed, create it with pgAdmin or:

```sql
CREATE DATABASE "ourland-api";
```

Start the API in one terminal:

```powershell
cd backend
npm run dev
```

Start the frontend in another terminal, from the project root:

```powershell
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to `http://127.0.0.1:3000`. The explicit IPv4 address avoids other local servers bound to the IPv6 localhost address. The API runs the initial table migration automatically on startup. Schema synchronization is disabled; future schema changes should use migrations.

## Registration validation and responses

Both the browser and API validate required fields, name characters and lengths, certificate/card characters and lengths, Nigerian state selection, email format and length, and Nigerian phone format. These are format checks; they do not verify certificate/card authenticity. Names and document numbers are trimmed, email is lowercased, and phone spaces, parentheses and hyphens are removed before saving. The API rejects extra properties and returns HTTP 400 with field-specific errors. Each valid submission creates a new record; repeat submissions are permitted.

Example request body:

```json
{
  "firstName": "Chukwuemeka",
  "lastName": "Okafor",
  "nyscCertNo": "SC/22A/0012345",
  "votersCardNo": "90LS1234567890123",
  "stateOfResidence": "Lagos",
  "email": "example@mail.com",
  "whatsapp": "+2348012345678"
}
```

A successful response is HTTP 201 with `referenceId` and `createdAt`. The form shows success after this response. Failed requests preserve entered data and show an error. There is no public endpoint to list submitted personal data.

## Contact messages

The contact form submits `fname`, `lname`, `email`, `phone`, `subject`, and `message` to `POST /api/contact-messages`. Phone is optional; the other fields are required. The API validates field lengths and formats, restricts subjects to the available form topics, trims names/message/phone, and lowercases email. Messages are stored in the `contact_messages` table by a migration run automatically on API startup. Successful responses return only `referenceId` and `createdAt`; there is no public endpoint to read submitted messages.

## Admin access and submission management

The admin console is available at `/admin`. The API creates its admin/session tables and adds `pending` status plus internal notes to both submission tables through migrations on startup.

To create the first administrator, set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in the backend environment, then start the API. Use a unique password of 12-128 characters including lowercase and uppercase letters, a number, and a symbol. Bootstrap only creates the first account when no admins exist; remove both environment variables after the initial creation. Admins can add and disable other admins from the console. An active admin cannot disable their own account, and at least one active admin is required.

Admin login uses an eight-hour, HttpOnly, SameSite=Strict cookie. In development, admin requests and CSV downloads always use the Vite `/api` proxy, even when `VITE_API_URL` is set, to keep the session cookie on the frontend host. Login confirms the session before opening the submission list. Production cookies require HTTPS. Keep the frontend and API on the same site so the browser sends the session cookie; configure `FRONTEND_ORIGINS` for the frontend origin. The console lists and searches registrations/contact messages, displays submitted details, allows review status and private-note updates, permanently deletes records, and exports each form type to CSV. These operations require an active admin session; there are no public read endpoints.

## Checks

```powershell
npm run build
npm run lint
npm test --prefix backend
```

To also test a real PostgreSQL save, run from `backend`:

```powershell
$env:RUN_DATABASE_TESTS = '1'
npm test
```

The API tests cover validation, admin login/session access, and submission endpoints. PostgreSQL integration tests run migrations, insert test records, verify saved fields, and delete them afterward. Use a test database in CI.

## Deployment configuration

### Docker: build and start everything

The root `Dockerfile` builds the frontend and API into one production image.
Nest serves the frontend and `/api` on the same origin, including React Router
fallbacks for `/admin` and `/form`. No frontend API URL is required. Environment
files are excluded from the image; credentials are supplied at runtime.

With Docker running and `backend/.env` configured, run from the repository root.

In Git Bash, Linux, or macOS:

```sh
bash ./deploy.sh
```

In PowerShell:

```powershell
./deploy.ps1
```

To launch the PowerShell script from Git Bash instead, use
`powershell.exe -NoProfile -File ./deploy.ps1`. A `.ps1` file uses PowerShell
syntax and cannot be executed directly as a Bash script.

Or use Compose directly:

```sh
docker compose --env-file backend/.env up --build -d --wait
```

Open `http://localhost:8080`, or `/admin` for administration. Compose starts a
separate PostgreSQL container, waits for the database, runs the API's pending
migrations on startup, and waits for the app's `/api/health` check. It uses the
database name, username, password and initial admin settings from `backend/.env`,
but overrides the database host to the Compose service. This is a **new database**;
existing records in your laptop's PostgreSQL are not imported.

PostgreSQL records persist in the `postgres_data` Docker volume across restarts
and rebuilds. The database and API share the container network; only the app port
is exposed to the host. Changing the database password after initialization also
requires changing the password in PostgreSQL; editing the env file alone does not
change an existing database user's password.

```sh
docker compose --env-file backend/.env logs -f app
docker compose --env-file backend/.env down
```

`down` stops the stack and retains its data. Do not add `--volumes` unless you
intend to delete the database. Set `HTTP_PORT` in the environment file to change
the public port. For a public server, put the app behind an HTTPS reverse proxy
and set `FRONTEND_ORIGINS` to the public HTTPS origin. Production admin cookies
require a secure connection; plain HTTP is only suitable for localhost testing.

### Vercel: one container deployment with a hosted database

The root `vercel.json` selects Vercel's Container framework. Keep the Vercel
project Root Directory at the repository root and let the Container preset build
the Dockerfile. Clear previous Vite build/output overrides. The image serves both
frontend and backend; there is no separate frontend/backend deployment or external
API rewrite to configure.

In the Vercel project environment, configure:

```dotenv
NODE_ENV=production
PORT=8080
DATABASE_URL=your-hosted-postgresql-connection-string
FRONTEND_ORIGINS=https://your-project.vercel.app
BOOTSTRAP_ADMIN_EMAIL=your-admin-email
BOOTSTRAP_ADMIN_PASSWORD=your-strong-initial-admin-password
```

Use your database provider's TLS settings, such as `sslmode=require` in the URL,
or `POSTGRES_SSL=true` for verified TLS. The app limits each instance's database
pool to five connections; use your provider's pooled connection endpoint when
deploying on Vercel. Alternatively, configure the individual `POSTGRES_*` variables
instead of `DATABASE_URL`.

Push the changes to the repository connected to Vercel to trigger a deployment.
Vercel runs the application image; the Compose PostgreSQL service is only for
local/server deployments. A hosted PostgreSQL database is required on Vercel.
Remove bootstrap variables after the first admin is created. Existing records
must be migrated separately if you want them in the hosted database.

The existing API runs migrations at startup. For multiple production replicas,
coordinate schema migrations as a separate release operation before scaling.

References: [Vercel Container Runtime](https://vercel.com/docs/functions/runtimes/container).

### Separate frontend and API deployments

Build the API with `npm run build --prefix backend`, then start it with `npm start --prefix backend`. Set the `POSTGRES_*` variables in the environment or in `backend/.env`. `PORT` defaults to `3000`.

For the frontend, set `VITE_API_URL` to the backend origin before building, or configure your hosting reverse proxy to forward `/api` to the backend. The Vite development proxy is not included in the production build. Set `FRONTEND_ORIGINS` on the backend to a comma-separated list of allowed frontend origins. Serve the deployed frontend and API over HTTPS.

Implementation references: [NestJS validation](https://docs.nestjs.com/techniques/validation) and [TypeORM migration configuration](https://typeorm.io/docs/migrations/setup/).
