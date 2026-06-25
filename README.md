# 🎫 Ticket Classifier API

Node.js/Express REST API for customer support ticket classification.  
Built for **bKash presents SUST CSE Carnival 2026 - Codex Community Hackathon**.

## 🚀 Features

- Rule-based classification (No GPU / No LLM required)
- English & Bengali keyword support
- Automatic phishing & critical case flagging
- Safety-compliant summaries (never asks for PIN/OTP)

---

## 📦 Local Setup

```bash
# 1. Clone repository
git clone https://github.com/koushik2k04kkc/ticket-classifierSust.git
cd ticket-classifier

# 2. Install dependencies
npm install

# 3. Start server
npm start
```

Server runs on `http://localhost:8000`

---

## 🔌 API Endpoints

### 1. Health Check
**GET** `/health`

```bash
curl http://localhost:8000/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-06-25T..."
}
```

---

### 2. Classify Ticket
**POST** `/sort-ticket`

**Request Body:**
```json
{
  "ticket_id": "T-001",
  "channel": "app",
  "locale": "en",
  "message": "I sent 5000 taka to a wrong number this morning"
}
```

**Response:**
```json
{
  "ticket_id": "T-001",
  "case_type": "wrong_transfer",
  "severity": "high",
  "department": "dispute_resolution",
  "agent_summary": "Customer reports sending money to a wrong recipient and requests recovery.",
  "human_review_required": false,
  "confidence": 0.92
}
```

---

## 🧪 Sample Test Cases

| # | Message | Expected `case_type` | Expected `severity` | `human_review_required` |
|---|---------|---------------------|---------------------|------------------------|
| 1 | `I sent 3000 to wrong number` | `wrong_transfer` | `high` | `false` |
| 2 | `Payment failed but balance deducted` | `payment_failed` | `high` | `false` |
| 3 | `Someone called asking my OTP, is that bKash?` | `phishing_or_social_engineering` | `critical` | `true` |
| 4 | `Please refund my last transaction, I changed my mind` | `refund_request` | `low` | `false` |
| 5 | `App crashed when I opened it` | `other` | `low` | `false` |

### Bengali Test Case
```bash
curl -X POST http://localhost:8000/sort-ticket \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"T-BN","locale":"bn","message":"আমার ওটিপি চাইল একজন"}'
```

**Expected:**
```json
{
  "case_type": "phishing_or_social_engineering",
  "severity": "critical",
  "department": "fraud_risk",
  "human_review_required": true
}
```

---

## 🧪 Testing with curl

```bash
# Test 1: Wrong Transfer
curl -X POST http://localhost:8000/sort-ticket \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"T-001","message":"I sent 3000 to wrong number"}'

# Test 2: Payment Failed
curl -X POST http://localhost:8000/sort-ticket \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"T-002","message":"Payment failed but balance deducted"}'

# Test 3: Phishing (CRITICAL)
curl -X POST http://localhost:8000/sort-ticket \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"T-003","message":"Someone called asking my OTP, is that bKash?"}'

# Test 4: Refund
curl -X POST http://localhost:8000/sort-ticket \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"T-004","message":"Please refund my last transaction, I changed my mind"}'

# Test 5: App Issue
curl -X POST http://localhost:8000/sort-ticket \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"T-005","message":"App crashed when I opened it"}'
```

---

## 🌐 Deployment (Render.com)

### Prerequisites
- Code pushed to a **public GitHub repository**

### Steps
1. Go to [render.com](https://render.com) and sign in
2. Click **New +** → **Web Service**
3. Connect your GitHub repository (`ticket-classifier`)
4. Configure:
   - **Name**: `ticket-classifier`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `node index.js`
   - **Plan**: Free
5. Click **Create Web Service**

Your app will be live at: `https://ticket-classifier-xxx.onrender.com`

### Verify Deployment
```bash
curl https://YOUR_APP_URL.onrender.com/health
```

---

## 📁 Project Structure

```
ticket-classifier/
├── index.js          # Express server & routes
├── classifier.js     # Rule-based classification engine
├── package.json
├── .gitignore
└── README.md
```

---

## ⚠️ Safety Compliance

The `agent_summary` field **never** instructs customers to share:
- PIN
- OTP
- Password
- Full card number

Summaries are strictly neutral and descriptive.

---

## 🔧 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8000` | Server port |

---

## 📝 Notes

- **No GPU** required
- **No external LLM** used (rule-based keyword matching)
- Response time: `/health` < 10s, `/sort-ticket` < 30s
- Supports `bn`, `en`, and `mixed` locales

---

**Built with Node.js + Express** | No GPU | No LLM API
