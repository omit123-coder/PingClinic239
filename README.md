# PingClinic239

Veteran-gamer performance diagnosis consulting — website + Netlify Functions backend.

## Stack
- Static HTML/CSS/vanilla JS pages
- Netlify Functions (TypeScript) for the dynamic bits: case creation, file uploads (Netlify Blobs), PayPal order creation + capture, admin auth, diagnosis authoring
- Netlify DB (Neon Postgres) for case/lead storage
- Nodemailer over the founder's own Gmail (App Password) for notifications

## Local development
0. Install [Node.js](https://nodejs.org) (LTS) if it isn't already.
1. `npm install` (this also installs `netlify-cli` and `@netlify/database` locally — no global install needed, run everything via `npx netlify ...`).
2. `npx netlify login`, then `npx netlify link` (or `npx netlify sites:create --name <name>` first if there's no site yet) to connect this folder to a Netlify site.
3. `npx netlify database migrations apply` to provision the Neon-backed database and apply the schema in `netlify/database/migrations/`.
4. Copy `.env.example` to `.env` and fill in your PayPal **sandbox** app's Client ID/Secret (from developer.paypal.com → Apps & Credentials), a Gmail App Password, and an admin password. (`NETLIFY_DB_URL` is injected automatically — don't set it by hand.)
5. `npx netlify dev` — serves the static pages and functions together at `http://localhost:8888`, and starts the local dev database automatically. PayPal's sandbox checkout works directly against this local server (its `return_url`/`cancel_url` point back at `http://localhost:8888`) — no separate CLI/tunnel needed, unlike Stripe's webhook forwarding.

Note: opening the `.html` files directly in a browser (no server) will render the pages and design, but every `fetch('/api/...')` call (uploads, booking, admin) will fail — those only work under `netlify dev` or a real deploy.

## Deploying
Push to a Git repo connected to a Netlify site, or run `npx netlify deploy --prod`. Pending migrations in `netlify/database/migrations/` apply automatically on deploy. Set the real environment variables (live PayPal app credentials, `PAYPAL_API_BASE=https://api-m.paypal.com`, Gmail App Password, admin password, site URL) in the Netlify site's dashboard — never commit `.env`.

## Folder structure
See the plan this was built from for the full page/function list and data model.
