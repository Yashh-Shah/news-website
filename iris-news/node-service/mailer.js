const express = require('express');
const nodemailer = require('nodemailer');
const router = express.Router();

// Helper to create transport from environment variables or fallback
function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });
  }

  // Fallback dev transport (logs to console)
  return {
    sendMail: async (options) => {
      console.log('--- [DEV MAIL TRANSPORT] ---');
      console.log(`To: ${options.to}`);
      console.log(`Subject: ${options.subject}`);
      console.log(`Body:\n${options.text || options.html}`);
      console.log('-----------------------------');
      return { messageId: 'dev-mock-id-' + Date.now() };
    }
  };
}

router.post('/send-mail', async (req, res) => {
  const { to, subject, text, html } = req.body;

  if (!to || !subject || (!text && !html)) {
    return res.status(400).json({ error: 'Recipient (to), subject, and body (text/html) are required.' });
  }

  try {
    const transporter = createTransporter();
    const from = process.env.FROM_EMAIL || 'no-reply@iris.news';

    const info = await transporter.sendMail({
      from: `IRIS News <${from}>`,
      to,
      subject,
      text: text || '',
      html: html || undefined
    });

    console.log(`[Mailer] Sent email to ${to}: ${info.messageId || 'Success'}`);
    return res.json({ success: true, messageId: info.messageId });
  } catch (err) {
    console.error('[Mailer] Email delivery failed:', err.message);
    return res.status(500).json({ error: 'Email delivery failed', details: err.message });
  }
});

module.exports = router;
