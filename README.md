# LendLoop

**Borrow what you need. Lend what you don’t.**

A board where neighbors list tools, borrow them from each other, and get automatic emails about their loans.

**Stack:** Next.js (App Router), Clerk, Convex, n8n, TypeScript, Tailwind CSS and shadcn/ui

- [Local setup](#local-setup)
- [Try it](#try-it)
- [Environment variables](#environment-variables)
- [Architecture](#architecture)
- [Security and data minimization](#security-and-data-minimization)
- [Reliability](#reliability)
- [Known limits](#known-limits)
- [Running this in production](#running-this-in-production)

## Local setup

You need Node 24, Docker, and free [Clerk](https://clerk.com) and [Convex](https://convex.dev) accounts. On Windows, run the commands in WSL.

### 1. Clerk

1. Create an application in the Clerk dashboard.
2. Turn on the [Convex integration](https://dashboard.clerk.com/apps/setup/convex) and copy the **Frontend API URL**.
3. Under **Sessions**, customize the session token and add this claim. Keep the claims that are already there.

   ```json
   "email": "{{user.primary_email_address}}"
   ```

### 2. App and Convex

```bash
npm install
npx convex dev --once
```

This asks you to log in, creates a project and adds its addresses to `.env.local`. The first run ends with an error, because Convex does not know your Clerk app yet. Set the address you copied and run it again:

```bash
npx convex env set CLERK_FRONTEND_API_URL https://your-app.clerk.accounts.dev
npx convex dev --once
```

Add your two Clerk keys to `.env.local`:

```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
```

Start the app and open http://localhost:3000:

```bash
npm run dev
```

### 3. Clerk webhook

This tells Convex about changed and deleted accounts. You can skip it for a quick look: new users are also saved when they open the app.

1. In Clerk, add a webhook endpoint with your `NEXT_PUBLIC_CONVEX_SITE_URL` followed by `/clerk-webhook`.
2. Subscribe it to `user.created`, `user.updated` and `user.deleted`.
3. Copy the **Signing Secret** (it starts with `whsec_`) from the endpoint's page in Clerk. Convex needs it to check that calls really come from Clerk. Run this command and paste it when asked:

   ```bash
   npx convex env set CLERK_WEBHOOK_SIGNING_SECRET
   ```

### 4. n8n

```bash
docker compose up -d
```

Open http://localhost:5678 and create the owner account **before** the next step, because the tunnel makes the n8n login page public. Then run:

```bash
./n8n/setup.sh    # creates the secrets, loads and publishes the workflows
./n8n/tunnel.sh   # gives Convex an address where it can reach n8n
```

Run `tunnel.sh` again whenever the tunnel restarts, because its address changes.

### 5. Demo data

Sign in, open **My listings** and choose a username. Then run:

```bash
npx convex run seed:run '{"username": "your_username"}'
npx convex run admin:makeAdmin '{"username": "your_username"}'
```

`npx convex run seed:clear` removes the demo data.

## Try it

Emails go to Mailpit, a fake inbox at http://localhost:8025. Nothing leaves your machine.

1. In **Incoming requests**, approve one of the two requests for your circular saw. The other one is declined, because the dates overlap.
2. Two emails arrive in Mailpit, and each loan card shows its last email.
3. In n8n, open **LendLoop: overdue reminders** and click **Execute workflow**. The borrowers of overdue tools get a reminder.
4. Run it again. Nothing is sent, because each loan gets one reminder a day.
5. In **Admin**, see all loans, remove a listing or mark a Trusted Lender.

## Environment variables

| Name | Where | What it is for |
|---|---|---|
| `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL` | `.env.local` | Your Convex project. Added by `npx convex dev` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `.env.local` | Clerk in the browser |
| `CLERK_SECRET_KEY` | `.env.local` | Clerk on the Next.js server. **Secret** |
| `CLERK_FRONTEND_API_URL` | Convex | Which Clerk app Convex accepts sign-ins from |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Convex | Checks calls from Clerk. **Secret** |
| `N8N_WEBHOOK_URL` | Convex | Where to reach n8n. Set by `tunnel.sh` |
| `N8N_WEBHOOK_SECRET` | Convex and `n8n/.env` | Signs calls from Convex to n8n. Set by `setup.sh`. **Secret** |
| `N8N_CALLBACK_SECRET` | Convex and `n8n/.env` | Signs calls from n8n to Convex. Set by `setup.sh`. **Secret** |

Git ignores both files. n8n keeps its copies of the secrets as encrypted credentials.

## Architecture

```mermaid
flowchart LR
  Browser -->|sign in| Clerk
  Browser <-->|live data| Convex
  Clerk -->|signed webhook| Convex
  Convex -->|signed webhook| n8n
  n8n -->|signed calls| Convex
  n8n -->|email| Mailpit
```

- **Next.js** serves the pages. It has no API routes of its own.
- **Clerk** handles accounts and sign-in.
- **Convex** holds the data and all the rules. The browser calls its functions directly, and pages update live.
- **n8n** sends the emails.

**Request notifications.** When a loan changes, the same database transaction saves the change, adds a notification and schedules the call to n8n. n8n checks the signature, sends the email and confirms, and Convex marks the notification as sent.

**Overdue reminders.** Every day at 08:00 UTC, n8n asks Convex for the overdue loans, emails each borrower and reports each result back.

| Folder | Contains |
|---|---|
| [convex/](convex) | Tables, rules and endpoints. See the [backend reference](docs/backend.md) |
| [components/features/](components/features) | Loads data and runs actions |
| [components/views/](components/views) | What the pages look like. No Convex or Clerk calls |
| [components/ui/](components/ui) | shadcn/ui components |
| [n8n/](n8n) | Exported workflows and setup scripts |
| [docs/](docs) | [Decisions](docs/decisions.md) with their reasons, plans, features and bugs |

## Security and data minimization

**Permissions**
- Every rule is enforced inside Convex functions. Hiding a button in the app is only for convenience.
- The user always comes from the verified Clerk token, never from an argument the browser sends.
- Someone else's tool or loan gives the same error as one that does not exist.
- The first admin can only be set from the command line.

**Calls between services**
- Every call between Convex and n8n is signed with HMAC-SHA256 over the time and the exact body. Calls more than 5 minutes old are refused.
- Clerk’s webhook is checked with Clerk’s own signature.
- Each direction has its own secret, so a call to n8n cannot be reused against Convex.
- Secrets are only in environment variables and n8n credentials. The exported workflows contain none.

**Data**
- Neighbors see each other's username, never an email address. No function the app can call returns one.
- Visitors get only the name and category of available tools.
- n8n gets only what one email needs: the recipient's address, the other person's username, the tool, the dates and the notification's type and ID.
- n8n does not keep the data of successful workflow runs.
- When an account is deleted, its email is erased and its tools are unlisted. The username stays on past loans.

## Reliability

- **Retries:** Convex tries n8n five times over about 36 minutes. n8n tries each email and each call to Convex three times.
- **No duplicates:** each notification has a unique key, so repeated calls never add a second one. Each loan gets at most one reminder row per day.
- **Visible failures:** a failed workflow run sends an alert through a separate error workflow. If n8n cannot be reached at all, Convex marks the notification as failed, and the loan card shows it.

## Known limits

- **Duplicate emails are possible, but rare.** If an email is sent but the confirmation is lost, the retry sends it again.
- **A late retry can be outdated.** If a request is cancelled while n8n is down, the owner can still get the "new request" email afterwards.
- **Someone who deletes their account while holding a tool gets no reminders,** because their email is erased. The owner still sees the loan as overdue.
- **Most lists read at most 100 rows.**
- **Dates are in UTC.**

## Running this in production

- **n8n:** host it at a fixed address with a real database, and make only the webhook public instead of the whole site. Delete failed runs sooner, because they contain the recipient's email.
- **Email:** use a real email provider, and pass it the notification ID so it can reject duplicates.
- **Slow or many emails:** let n8n answer immediately and report the result later, as the reminders already do. Add a job that finds notifications stuck on `pending`.
- **Outdated emails:** check that the loan has not changed again before each retry.
- **Abuse:** limit how many requests a user can send, so nobody can flood an owner with emails.
- **Growth:** add pagination to the lists.
- **Speed:** load the first items on the server, and keep lists in memory between pages.
- **Operations:** use the production versions of Clerk and Convex, run checks before each release, and send alerts to a channel people watch.

The reasons behind these choices are in [docs/decisions.md](docs/decisions.md).
