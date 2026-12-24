# Korea Life Toolkit

A web app that helps international residents of South Korea keep transport spending, TOPIK and KIIP dates, and bills in one calm place. In English, Korean, Uzbek and Russian, by day or by night.

![Dashboard with a 60-day timeline of upcoming bills and exam dates](docs/screenshots/dashboard.png)

| Expenses                                                     | Deadlines                                                      | Bills                                                  |
| ------------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------ |
| ![Expenses on a phone](docs/screenshots/expenses-mobile.png) | ![Deadlines on a phone](docs/screenshots/deadlines-mobile.png) | ![Bills on a phone](docs/screenshots/bills-mobile.png) |

**Live demo:** not deployed yet. See [Deploying](#deploying).

## Run it

You need Node.js 22.13 or newer. You don't need to install PostgreSQL: a real one is downloaded with the packages and keeps its data in `.data/`.

```bash
npm install
npm run setup   # first time only: creates .env, the database and the demo account
npm run dev
```

Open <http://localhost:3000> and choose **Try the demo account**, or sign in with `demo@example.com` / `seoul-demo-2026`.

To try it on a phone or tablet, connect it to the same Wi-Fi and open the "Network" address that `npm run dev` prints, for example `http://192.168.1.100:3000`.

To use your own PostgreSQL, change `DATABASE_URL` in `.env` before running `npm run setup`.

## Android app

The same screens as an app that works without the internet, an account or a server. Records stay in one private file on the device.

```bash
npm run android   # writes android/build/korea-life-toolkit.apk
```

`android/app` bundles the pages, services and validation from `src` and swaps only what needs a server: the database, the session and the router. `android/shell` is the small Android part around it. The first lines of `android/build.sh` list the tools it needs. It asks for no permissions, so it can't go online.

## What it does

- **Transport expenses.** Add, edit, filter and delete, with undo. Monthly totals, category breakdown, six-month trend and comparison with the month before.
- **Study deadlines.** Exam date, registration window, official link, notes, and the day you last checked the dates.
- **Bills.** Upcoming, overdue and paid, with an optional amount. Each payment change is kept in a history.
- **Dashboard.** The next 60 days as one glowing line that rises where more is due, with Korean D-day counts. Drag along it, use the arrows, or choose a date from the list.
- **Reminders** on the dashboard from the day you choose.
- **Accounts.** Sign up, sign in, password reset, password change, and full account deletion.
- **Four languages.** English, 한국어, Oʻzbekcha and Русский, including dates, form errors and the password reset email. A first visit follows the browser's language.
- **Night and day mode.** Night first, and it remembers your choice. The sun or the moon rises slowly when you switch.
- **Korean terms** you'll meet on official exam pages and bills, with romanization.

## How it's built

| Layer      | Choice                                                                       |
| ---------- | ---------------------------------------------------------------------------- |
| App        | Next.js 16 (App Router), React 19, TypeScript                                |
| Styling    | Tailwind CSS 4                                                               |
| Validation | Zod, with the same schemas in the forms and the API                          |
| Database   | PostgreSQL with Prisma 7                                                     |
| Sign-in    | Better Auth: scrypt hashes, database sessions, HttpOnly cookies, rate limits |
| Tests      | Vitest, React Testing Library, Playwright                                    |

```mermaid
flowchart LR
  B[Browser] -->|reads| P[Server pages]
  B -->|writes JSON| R[Route handlers]
  R --> H[Origin check, session, Zod]
  P --> S[Services]
  H --> S
  D[Domain rules] --- S
  S -->|always scoped by userId| O[Prisma] --> DB[(PostgreSQL)]
```

```
src/domain      Pure rules: dates, money, overdue bills, totals, input schemas. No framework.
src/i18n        Languages: every text, date formats, and how a language is picked.
src/server      Database, sign-in, and services that enforce ownership.
src/app/api     Thin route handlers: authenticate, validate, call a service.
src/app         Pages.
src/components  Interface.
tests           unit, component, integration (real database), e2e (real browser).
```

### Data model

```mermaid
erDiagram
  User ||--o{ Expense : owns
  User ||--o{ Deadline : owns
  User ||--o{ Bill : owns
  Bill ||--o{ BillChange : "keeps history"
  Expense { date occurredOn
    int amountKrw
    enum category }
  Deadline { enum kind
    date eventDate "null if not announced"
    date registrationStart
    date registrationEnd
    string officialUrl
    date verifiedOn }
  Bill { int amountKrw "null if not known"
    date dueDate
    enum status "UPCOMING or PAID"
    datetime paidAt }
```

The full schema, including the sign-in tables, is in [`prisma/schema.prisma`](prisma/schema.prisma).

### API

| Endpoint                                    | Purpose                                                        |
| ------------------------------------------- | -------------------------------------------------------------- |
| `GET /api/dashboard?month=YYYY-MM`          | Dashboard summary                                              |
| `GET /api/reports/monthly?month=&category=` | Totals, categories and trend                                   |
| `GET POST /api/expenses`                    | List (`month`, `category`, `page`, `pageSize`) and create      |
| `GET PATCH DELETE /api/expenses/:id`        | One expense                                                    |
| `GET POST /api/deadlines`                   | List (`when`, `kind`) and create                               |
| `GET PATCH DELETE /api/deadlines/:id`       | One deadline                                                   |
| `GET POST /api/bills`                       | List (`status`) and create                                     |
| `GET PATCH DELETE /api/bills/:id`           | One bill. Send `{"status": "PAID"}` alone to change its status |
| `GET PATCH /api/settings`                   | Name, timezone, reminders                                      |
| `/api/auth/*`                               | Handled by Better Auth                                         |

Success is `{ "data": ... }`. Failure is `{ "error": { "code", "message", "fields"? } }` with status 400, 401, 403, 404 or 500.

## Decisions worth explaining

- **Ownership lives in the query.** Every service takes the session's user id and puts it in the `WHERE` clause. Someone else's record answers 404, the same as one that doesn't exist, so ids can't be probed. [`access.test.ts`](tests/integration/access.test.ts) tries it on every resource.
- **Won is an integer.** There are no floats anywhere. Zod checks it, and a database constraint backs it up.
- **A date is not a moment.** An exam on 11 April is stored as a `date` and handled as `"2027-04-11"`, so it can't slip a day between timezones.
- **"Overdue" is never stored.** It depends on today in the user's timezone, so it's worked out on every read. A test moves the clock across midnight in Seoul to prove it.
- **Totals are never stored either.** They're summed from the matching expenses, so they can't drift.
- **Paying a bill is its own request.** An edit or a reminder can't mark a bill paid by accident.
- **Language and theme live in cookies.** The server reads them, so the first page it sends is already in the right language and colours, with no flash.
- **Translations are checked by TypeScript.** English sets the shape and a missing text fails the build. Form rules hold message keys, not sentences, so an error on screen changes language too. To add a language, add it to `src/i18n/config.ts` and follow the type errors.
- **Motion explains a change.** A paid bill leaves and the rest move up, a total counts to its new value, night spreads from the switch. It uses CSS and the browser's own APIs, with no animation library, and stays still for people who ask their device for less motion.
- **One app, not microservices.** The service layer could move behind another server later. Nothing needs it yet.
- **No pretend integrations.** Toss and K-Pass aren't connected, and exam dates are the user's own, with a link to check them.

## Tests

```bash
npm test                 # unit, component and database tests
npx playwright install chromium   # once
npm run test:e2e         # browser tests on desktop and Android sizes
npm run lint && npm run typecheck
```

Tests use a separate database, `korea_life_toolkit_test`. GitHub Actions runs everything on each push.

## Deploying

Any Node host with PostgreSQL works. On Vercel:

1. Create a PostgreSQL database (Neon or Supabase, for example) and import this repository.
2. Set the environment variables below.
3. From your computer, create the tables: `DATABASE_URL="..." npm run db:deploy`
4. For the public demo account: `DATABASE_URL="..." npm run db:seed`

| Variable                       | Needed             | Purpose                                                              |
| ------------------------------ | ------------------ | -------------------------------------------------------------------- |
| `DATABASE_URL`                 | Yes                | PostgreSQL connection string. Use the pooled one on serverless hosts |
| `BETTER_AUTH_SECRET`           | Yes                | Signs session cookies. Generate a new one for production             |
| `BETTER_AUTH_URL`              | Yes                | The site's address, for example `https://example.vercel.app`         |
| `DEMO_MODE`                    | No                 | `true` shows the demo button                                         |
| `RESEND_API_KEY`, `EMAIL_FROM` | For password reset | Sends reset emails through Resend                                    |

## Known limitations

- Reminders appear on the dashboard only. No email or push is sent.
- Without an email provider, a production server can't reset passwords. In development, the link is printed in the terminal.
- Email addresses aren't verified at sign-up.
- Rate limits cover sign-in endpoints, not the record endpoints.
- Text you type yourself stays in the language you wrote it in. The demo's sample records are translated.
- Language and theme are remembered per browser, not per account.
- Everyone shares the demo account. Run `npm run db:seed` to restore it.

## Roadmap

Planned, not built: CSV export and import, calendar view, email reminders, repeating bills, a directory of official links.

## Not official

A personal organizer. It isn't a government service, bank, immigration adviser or exam registration service.

The typeface is [Onest](https://github.com/googlefonts/onest), under the SIL Open Font License.
# Korea-Life-Toolkit
