# DailyReport AI

A lightweight, local-first web app that turns daily work notes into structured management reports using the **Groq API**, visualizes section counts, exports A4 PDFs/HTML, and sends approved reports via SMTP email.

## Features

- **Password-protected dashboard** (`APP_PASSWORD` checked via `x-password` header)
- **Auto-saving daily notes** — saves to local SQLite (`database/reports.db`) 800 ms after typing stops
- **AI report generation (Groq)** — converts raw notes into JSON with an executive summary and categorized sections (`Key activities`, `Technical and development`, `Project coordination`, `Team and operations`, `QA and testing`, `Client communication`, `Pending`, `Blockers`, `Next priorities`)
- **Review & approval workflow** — `draft` → `awaiting approval` → `approved` → `sending` → `sent` (sent reports are locked)
- **Visual breakdown** — horizontal bar chart of item counts per section (Recharts)
- **Export** — download formatted **A4 PDF** (via Puppeteer) or standalone **HTML**
- **Email delivery** — sends HTML report body + `report-YYYY-MM-DD.pdf` attachment via Nodemailer
- **Scheduled auto-generation** — checks every 5 minutes and generates missed/due reports at `REPORT_TIME` (default `20:00` `Asia/Kolkata`)
- **Dark / light theme toggle** and full **History** list

## Tech Stack

- **Backend:** Node.js 22.13+ (`node:sqlite`), Express, `node-cron`, Nodemailer, Puppeteer
- **Frontend:** React 18, Vite 6, Recharts
- **AI Provider:** Groq API (`openai/gpt-oss-120b` by default)
- **Database:** SQLite (`database/reports.db`)

## Prerequisites

- **Node.js `22.13+`** (required for built-in `node:sqlite`)
- **Groq API key** from [console.groq.com/keys](https://console.groq.com/keys)
- **SMTP credentials** (optional, only needed to send emails — for Gmail, use an App Password)

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create `.env` from the example**
   ```bash
   cp .env.example .env
   ```
   On Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```

3. **Configure `.env`**
   ```env
   APP_PASSWORD=your-strong-password
   PORT=4000
   GROQ_API_KEY=gsk_your_groq_api_key
   GROQ_MODEL=openai/gpt-oss-120b
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-gmail-app-password
   MAIL_TO=recipient@example.com
   MAIL_CC=
   # Optional: daily auto-generation time in Asia/Kolkata (24h HH:MM)
   REPORT_TIME=20:00
   ```

4. **Build and start**
   ```bash
   npm run build
   npm start
   ```
   Open **http://localhost:4000**.

## Development

```bash
npm run dev
```
Runs the Express server (`PORT`, default `4000`) and Vite dev server (**http://localhost:5173**) together.

## Project Structure

```text
dailyreport-ai/
├── client/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx        # React UI (login, editor, chart, history, actions)
│       └── style.css       # Light/dark styles
├── database/
│   └── reports.db          # SQLite DB (auto-created, gitignored)
├── server/
│   └── index.js            # Express API, Groq client, PDF/HTML, SMTP, cron
├── .env.example
└── package.json
```

## API Endpoints

All `/api/*` endpoints require the header `x-password: <APP_PASSWORD>`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/days` | List all saved dates (newest first) |
| `PUT` | `/api/days/:date` | Save daily `input` notes or edited `report` JSON |
| `POST` | `/api/days/:date/generate` | Generate structured report via Groq |
| `POST` | `/api/days/:date/approve` | Approve report (`awaiting approval` → `approved`) |
| `POST` | `/api/days/:date/send` | Email report + PDF attachment (`approved` → `sent`) |
| `GET` | `/api/days/:date/pdf` | Download A4 PDF |
| `GET` | `/api/days/:date/html` | Download standalone HTML |

## Backup & Restore

- **Backup:** Stop the app and copy the `database/` folder.
- **Restore:** Copy `database/` back and restart the app.

## Security Notes

- The server binds to `127.0.0.1` (localhost only).
- `.env` stores your `APP_PASSWORD`, `GROQ_API_KEY`, and `SMTP_PASS` in plain text — keep it private and never commit it (it is already in `.gitignore`).
- For Gmail, always use an **App Password** instead of your main account password.

## Troubleshooting

- **`Set GROQ_API_KEY in .env`** — add your key from [console.groq.com/keys](https://console.groq.com/keys) to `.env`.
- **`Groq error 401`** — invalid or revoked `GROQ_API_KEY`.
- **`Groq error 404`** — invalid `GROQ_MODEL` name in `.env`.
- **PDF export errors** — run `npx puppeteer browsers install chrome`.
- **Email fails** — verify `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_TO`. For Gmail, make sure 2-Step Verification and an App Password are enabled.
