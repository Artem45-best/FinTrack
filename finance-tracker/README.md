# 💰 FinTrack — Personal Finance Tracker

A full-stack personal finance tracker built with React + Node.js/Express + SQLite.

---

## 🚀 Quick Start (3 steps)

### Prerequisites
- Node.js 18+ ([download](https://nodejs.org))
- npm 9+

### Step 1: Install dependencies
```bash
cd finance-tracker
npm install           # installs concurrently at root
npm run install:all   # installs backend + frontend deps
```

### Step 2: Seed the database with demo data
```bash
npm run seed
```
This creates a demo account with 3 months of transaction history.

**Demo credentials:** `demo@fintrack.app` / `demo123`

### Step 3: Start the app
```bash
npm run dev
```

This starts:
- **Backend API** → http://localhost:3001
- **Frontend** → http://localhost:3000

Open http://localhost:3000 in your browser and log in!

---

## 📁 Project Structure

```
finance-tracker/
├── package.json              # Root: concurrent dev scripts
│
├── backend/
│   ├── server.js             # Express entry point (port 3001)
│   ├── package.json
│   ├── db/
│   │   ├── database.js       # SQLite schema + connection
│   │   └── seed.js           # Demo data seeder
│   ├── middleware/
│   │   └── auth.js           # JWT authentication middleware
│   └── routes/
│       ├── auth.js           # POST /api/auth/login|register, GET /api/auth/me
│       ├── transactions.js   # CRUD + analytics summary
│       └── finance.js        # Accounts, budgets, goals, subscriptions, categories
│
└── frontend/
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js           # React entry
        ├── index.css          # Design system (CSS variables, components)
        ├── App.js             # Router + theme sync
        ├── contexts/
        │   └── AuthContext.js # Auth state + login/logout
        ├── utils/
        │   ├── api.js         # Axios API client
        │   └── format.js      # Currency, date formatters
        ├── components/
        │   ├── common/
        │   │   └── AppLayout.js          # Sidebar + outlet
        │   └── transactions/
        │       └── TransactionModal.js   # Add/edit modal
        └── pages/
            ├── LoginPage.js
            ├── Dashboard.js
            ├── TransactionsPage.js
            ├── AnalyticsPage.js
            ├── BudgetsPage.js
            ├── GoalsPage.js
            ├── AccountsPage.js
            ├── SubscriptionsPage.js
            └── SettingsPage.js
```

---

## 🗃️ Database Schema

SQLite database stored at `backend/db/finance.db`

| Table | Description |
|-------|-------------|
| `users` | User accounts with settings |
| `accounts` | Financial accounts (bank, cash, card, etc.) |
| `categories` | Income/expense categories (system + custom) |
| `transactions` | All financial transactions |
| `budgets` | Spending limits per category |
| `goals` | Savings goals with progress |
| `subscriptions` | Recurring payment tracking |

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login → returns JWT |
| GET | `/api/auth/me` | Get current user |

### Transactions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transactions` | List (with filters) |
| POST | `/api/transactions` | Create |
| PUT | `/api/transactions/:id` | Update |
| DELETE | `/api/transactions/:id` | Delete |
| GET | `/api/transactions/analytics/summary` | Summary + charts data |

### Finance
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/accounts` | Account CRUD |
| GET/POST | `/api/categories` | Category CRUD |
| GET/POST/PUT/DELETE | `/api/budgets` | Budget CRUD |
| GET/POST/PUT/DELETE | `/api/goals` | Goal CRUD |
| GET/POST/PUT/DELETE | `/api/subscriptions` | Subscription CRUD |
| PUT | `/api/settings` | Update user settings |
| GET | `/api/export/csv` | Export transactions as CSV |

---

## ✨ Features

| Feature | Status |
|---------|--------|
| Dashboard with balance + charts | ✅ |
| Income / Expense / Transfer tracking | ✅ |
| Multi-account support | ✅ |
| Expense categories (14 built-in) | ✅ |
| Budget limits + progress | ✅ |
| Savings goals + completion estimates | ✅ |
| Subscription tracker | ✅ |
| Analytics: pie, bar, area charts | ✅ |
| Dark & Light theme | ✅ |
| CSV export | ✅ |
| JWT authentication | ✅ |
| Search + filter transactions | ✅ |
| Pagination | ✅ |
| Responsive design | ✅ |

---

## 🔧 Configuration

### Environment variables (optional)

**Backend** — create `backend/.env`:
```env
PORT=3001
JWT_SECRET=your-secure-secret-here
```

**Frontend** — create `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:3001/api
```

---

## 🔄 Resetting Demo Data

To reset and re-seed the database:
```bash
rm backend/db/finance.db
npm run seed
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router 6 |
| Charts | Recharts |
| Icons | Lucide React |
| Toasts | React Hot Toast |
| HTTP Client | Axios |
| Backend | Node.js, Express 4 |
| Database | SQLite (better-sqlite3) |
| Auth | JWT (jsonwebtoken) |
| Password | bcryptjs |
| Fonts | Syne + DM Sans + DM Mono (Google Fonts) |

---

## 🐛 Troubleshooting

**Port already in use:**
```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill -9
```

**Database locked:**
```bash
rm backend/db/finance.db
npm run seed
```

**Module not found:**
```bash
npm run install:all
```
