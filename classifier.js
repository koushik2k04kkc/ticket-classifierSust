// ============================================
// Rule-Based Ticket Classifier
// Supports English & Bengali (bn/mixed) locales
// No GPU / No LLM / No external API calls
// ============================================

const CASE_TYPES = {
  WRONG_TRANSFER: 'wrong_transfer',
  PAYMENT_FAILED: 'payment_failed',
  REFUND_REQUEST: 'refund_request',
  PHISHING: 'phishing_or_social_engineering',
  OTHER: 'other'
};

const SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

const DEPARTMENTS = {
  CUSTOMER_SUPPORT: 'customer_support',
  DISPUTE_RESOLUTION: 'dispute_resolution',
  PAYMENTS_OPS: 'payments_ops',
  FRAUD_RISK: 'fraud_risk'
};

const KEYWORDS = {
  en: {
    [CASE_TYPES.WRONG_TRANSFER]: [
      'wrong number', 'wrong recipient', 'sent to wrong', 'mistakenly sent',
      'wrong account', 'sent money to wrong', 'transfer to wrong'
    ],
    [CASE_TYPES.PAYMENT_FAILED]: [
      'payment failed', 'transaction failed', 'balance deducted', 'money deducted but',
      'failed transaction', 'deducted but not', 'taka deducted', 'tk deducted',
      'cut but not received', 'debited but failed', 'balance cut'
    ],
    [CASE_TYPES.REFUND_REQUEST]: [
      'refund', 'return my money', 'money back', 'want refund', 'please refund',
      'give my money back', 'return the money', 'i want my money back'
    ],
    [CASE_TYPES.PHISHING]: [
      'otp', 'pin', 'password', 'scam', 'fraud call', 'asking for my',
      'phishing', 'social engineering', 'fake call', 'fake sms', 'fraudster',
      'asking otp', 'asking pin', 'asking password', 'asking my otp',
      'asking my pin', 'asking my password', 'wants my otp',
      'wants my pin', 'called asking', 'sms asking', 'asking for otp',
      'asking for pin', 'asking for password', 'called for otp', 'called for pin'
    ],
    [CASE_TYPES.OTHER]: [
      'app crashed', 'not working', 'bug', 'slow', 'login issue',
      'feature request', 'app not opening', 'stuck', 'freeze', 'error',
      'crash', 'hanging', 'loading', 'crashed'
    ]
  },
  bn: {
    [CASE_TYPES.WRONG_TRANSFER]: [
      'ভুল নম্বর', 'ভুলে পাঠিয়েছি', 'ভুল নম্বরে', 'ভুল অ্যাকাউন্টে',
      'ভুলে টাকা', 'ভুলে পাঠাই', 'rong number e', 'ভুল নম্বরে টাকা'
    ],
    [CASE_TYPES.PAYMENT_FAILED]: [
      'টাকা কেটে', 'পেমেন্ট ফেইল', 'ট্রানজেকশন ফেইল', 'ব্যালেন্স কেটে',
      'টাকা কাটা', 'কেটে নিয়েছে', 'failed hoyeche', 'tk kete geche',
      'টাকা কেটে গেছে', 'পেমেন্ট হয়নি'
    ],
    [CASE_TYPES.REFUND_REQUEST]: [
      'ফেরত চাই', 'রিফান্ড', 'টাকা ফেরত', 'টাকা ফেরত চাই', 'ফেরত দিন',
      'money back chai', 'return chai', 'ফেরত চাইছি', 'টাকা ফেরত দিন'
    ],
    [CASE_TYPES.PHISHING]: [
      'পিন চাইল', 'ওটিপি চাইল', 'পাসওয়ার্ড চাইল', 'ফিশিং', 'স্ক্যাম',
      'ভুয়া কল', 'পিন চেয়েছে', 'ওটিপি চেয়েছে', 'otp chay', 'pin chay',
      'password chay', 'bheua call', 'fraud call', 'পিন চাইছে', 'ওটিপি চাইছে',
      'আমার ওটিপি', 'আমার পিন'
    ],
    [CASE_TYPES.OTHER]: [
      'অ্যাপ ক্র্যাশ', 'চালু হয় না', 'স্লো', 'বাগ', 'লগিন হয় না',
      'app crash', 'khultese na', 'cholteche na', 'অ্যাপ খুলছে না',
      'অ্যাপ বন্ধ', 'অ্যাপ হ্যাং', 'ক্র্যাশ'
    ]
  }
};

const PRIORITY = [
  CASE_TYPES.OTHER,
  CASE_TYPES.REFUND_REQUEST,
  CASE_TYPES.PAYMENT_FAILED,
  CASE_TYPES.WRONG_TRANSFER,
  CASE_TYPES.PHISHING
];

function normalizeText(text) {
  if (!text) return '';
  return text.toLowerCase().trim().replace(/\s+/g, ' ');
}

function calculateConfidence(matches) {
  if (matches === 0) return 0.5;
  if (matches >= 3) return 0.95;
  if (matches === 2) return 0.85;
  if (matches === 1) return 0.75;
  return 0.6;
}

function classifyTicket(message, locale = 'en') {
  const text = normalizeText(message);
  const localesToCheck = locale === 'mixed' ? ['en', 'bn'] : [locale === 'bn' ? 'bn' : 'en'];

  const scores = {};
  const matchCounts = {};

  for (const type of Object.values(CASE_TYPES)) {
    scores[type] = 0;
    matchCounts[type] = 0;
  }

  for (const loc of localesToCheck) {
    const dict = KEYWORDS[loc] || KEYWORDS.en;
    for (const [caseType, words] of Object.entries(dict)) {
      for (const word of words) {
        if (text.includes(word.toLowerCase())) {
          scores[caseType] += 1;
          matchCounts[caseType] += 1;
        }
      }
    }
  }

  let maxScore = -1;
  let bestType = CASE_TYPES.OTHER;

  for (const type of PRIORITY) {
    if (scores[type] > maxScore) {
      maxScore = scores[type];
      bestType = type;
    } else if (scores[type] === maxScore && scores[type] > 0) {
      if (PRIORITY.indexOf(type) > PRIORITY.indexOf(bestType)) {
        bestType = type;
      }
    }
  }

  // If no matches at all, default to other
  if (maxScore === 0) {
    bestType = CASE_TYPES.OTHER;
  }

  // Determine severity
  let severity = SEVERITY.LOW;

  if (bestType === CASE_TYPES.PHISHING) {
    severity = SEVERITY.CRITICAL;
  } else if (bestType === CASE_TYPES.WRONG_TRANSFER || bestType === CASE_TYPES.PAYMENT_FAILED) {
    severity = SEVERITY.HIGH;
  } else if (bestType === CASE_TYPES.REFUND_REQUEST) {
    const urgencyWords = ['urgent', 'immediately', 'asap', 'emergency', 'quickly', 'right now'];
    const hasUrgency = urgencyWords.some(w => text.includes(w));
    severity = hasUrgency ? SEVERITY.MEDIUM : SEVERITY.LOW;
  } else if (bestType === CASE_TYPES.OTHER) {
    const urgencyWords = ['urgent', 'immediately', 'asap', 'cannot access', 'locked out'];
    const hasUrgency = urgencyWords.some(w => text.includes(w));
    severity = hasUrgency ? SEVERITY.MEDIUM : SEVERITY.LOW;
  }

  let department = DEPARTMENTS.CUSTOMER_SUPPORT;

  if (bestType === CASE_TYPES.WRONG_TRANSFER) {
    department = DEPARTMENTS.DISPUTE_RESOLUTION;
  } else if (bestType === CASE_TYPES.PAYMENT_FAILED) {
    department = DEPARTMENTS.PAYMENTS_OPS;
  } else if (bestType === CASE_TYPES.PHISHING) {
    department = DEPARTMENTS.FRAUD_RISK;
  } else if (bestType === CASE_TYPES.REFUND_REQUEST) {
    department = severity === SEVERITY.LOW
      ? DEPARTMENTS.CUSTOMER_SUPPORT
      : DEPARTMENTS.DISPUTE_RESOLUTION;
  }

  const humanReviewRequired = (severity === SEVERITY.CRITICAL || bestType === CASE_TYPES.PHISHING);

  const agentSummary = generateSafeSummary(message, bestType, text, severity);

  const confidence = calculateConfidence(matchCounts[bestType]);

  return {
    case_type: bestType,
    severity: severity,
    department: department,
    agent_summary: agentSummary,
    human_review_required: humanReviewRequired,
    confidence: parseFloat(confidence.toFixed(2))
  };
}

// ============================================
// SAFE SUMMARY GENERATOR
// NEVER asks customer to share PIN, OTP, password, or card number
// ============================================
function generateSafeSummary(message, caseType, normalizedText, severity) {
  const amountMatch = message.match(/(\d{3,6})\s*(taka|tk|টাকা|bdt|৳)/i);
  const amount = amountMatch ? `${amountMatch[1]} BDT` : null;

  switch (caseType) {
    case CASE_TYPES.WRONG_TRANSFER:
      return amount
        ? `Customer reports sending ${amount} to a wrong recipient and requests recovery.`
        : `Customer reports sending money to a wrong recipient and requests recovery.`;

    case CASE_TYPES.PAYMENT_FAILED:
      return amount
        ? `Customer reports a failed transaction where ${amount} was deducted from their balance.`
        : `Customer reports a failed transaction with balance deduction.`;

    case CASE_TYPES.REFUND_REQUEST:
      return `Customer is requesting a refund for a recent transaction.`;

    case CASE_TYPES.PHISHING:
      if (normalizedText.includes('otp') || normalizedText.includes('ওটিপি')) {
        return `Customer reports a suspicious contact attempting to obtain their OTP.`;
      }
      if (normalizedText.includes('pin') || normalizedText.includes('পিন')) {
        return `Customer reports a suspicious contact attempting to obtain their PIN.`;
      }
      if (normalizedText.includes('password') || normalizedText.includes('পাসওয়ার্ড')) {
        return `Customer reports a suspicious contact attempting to obtain their password.`;
      }
      return `Customer reports a suspicious contact attempting to obtain sensitive account information.`;

    case CASE_TYPES.OTHER:
      if (normalizedText.includes('crash') || normalizedText.includes('ক্র্যাশ') || normalizedText.includes('crashed')) {
        return `Customer reports the application crashing during use.`;
      }
      if (normalizedText.includes('login') || normalizedText.includes('লগিন') || normalizedText.includes('log in')) {
        return `Customer is experiencing issues accessing their account.`;
      }
      if (normalizedText.includes('slow') || normalizedText.includes('স্লো') || normalizedText.includes('lag')) {
        return `Customer reports slow performance or lag in the application.`;
      }
      if (normalizedText.includes('not working') || normalizedText.includes('cholteche na') || normalizedText.includes('চালু হয় না')) {
        return `Customer reports that the application or service is not functioning.`;
      }
      return `Customer reports a general issue with the application or service.`;

    default:
      return `Customer submitted a support ticket for review.`;
  }
}

module.exports = { classifyTicket };
