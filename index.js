const express = require('express');
const cors = require('cors');
const { classifyTicket } = require('./classifier');

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

// ============================================
// GET /health
// ============================================
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

// ============================================
// POST /sort-ticket
// ============================================
app.post('/sort-ticket', (req, res) => {
  try {
    const { ticket_id, channel, locale, message } = req.body;

    if (!ticket_id || typeof ticket_id !== 'string') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'ticket_id is required and must be a string'
      });
    }

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'message is required and must be a non-empty string'
      });
    }

    const validChannels = ['app', 'sms', 'call_center', 'merchant_portal'];
    if (channel && !validChannels.includes(channel)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `channel must be one of: ${validChannels.join(', ')}`
      });
    }

    const validLocales = ['bn', 'en', 'mixed'];
    const effectiveLocale = locale || 'en';
    if (locale && !validLocales.includes(locale)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `locale must be one of: ${validLocales.join(', ')}`
      });
    }

    const result = classifyTicket(message, effectiveLocale);

    const response = {
      ticket_id: ticket_id,
      case_type: result.case_type,
      severity: result.severity,
      department: result.department,
      agent_summary: result.agent_summary,
      human_review_required: result.human_review_required,
      confidence: result.confidence
    };

    res.status(200).json(response);

  } catch (error) {
    console.error('Error processing ticket:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An error occurred while processing the ticket'
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Endpoint ${req.method} ${req.path} not found`
  });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'Something went wrong'
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Ticket Classifier API running on http://0.0.0.0:${PORT}`);
  console.log(`📋 Health check: GET http://localhost:${PORT}/health`);
  console.log(`🔍 POST /sort-ticket: http://localhost:${PORT}/sort-ticket`);
});

module.exports = app;
