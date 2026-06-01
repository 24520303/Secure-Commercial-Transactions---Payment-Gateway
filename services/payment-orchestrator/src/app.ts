import express from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import https from 'https'
import fs from 'fs'
dotenv.config()

import paymentRoute from './routes/paymentRoute'
import stripeWebhookRoute from './routes/stripeWebhookRoute'

const app = express();

app.use(cors())

app.use('/api/stripe-webhook', stripeWebhookRoute)

app.use(express.json());

// mTLS should only be required for internal payment routes.
// Stripe webhook calls must be accepted without client certificate.
const PAYMENT_REQUIRE_CLIENT_CERT = process.env.PAYMENT_REQUIRE_CLIENT_CERT ?? 'true';
function checkClientCertMiddleware(req: any, res: any, next: any) {
  if (PAYMENT_REQUIRE_CLIENT_CERT === 'false') return next();
  const sock: any = req.socket;
  if (!sock || !sock.authorized) {
    return res.status(401).json({ error: 'Client certificate required or not authorized' });
  }
  try {
    const peer = sock.getPeerCertificate && sock.getPeerCertificate();
    if (peer && peer.subject) {
      (req as any).clientCertSubject = peer.subject;
    }
  } catch (e) {}
  return next();
}

app.use('/api/payment', checkClientCertMiddleware);
app.use('/api/payment/', paymentRoute)

app.get('/', (req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
});

const PORT = Number(process.env.PORT) || 8083;
const CERT_DIR = process.env.PAYMENT_CERT_DIR || '/app/certs';

// Create HTTPS server; allow unauthenticated TLS connections and enforce mTLS per-route.
try {
  const key = fs.readFileSync(`${CERT_DIR}/payment.key`);
  const cert = fs.readFileSync(`${CERT_DIR}/payment.crt`);
  const ca = fs.readFileSync(`${CERT_DIR}/ca.crt`);

  const server = https.createServer({
    key,
    cert,
    ca,
    requestCert: true,
    rejectUnauthorized: false,
  }, app);

  server.listen(PORT, () => {
    console.log(`Service Payment Orchestrator (mTLS) running on port ${PORT}`);
  });
} catch (err) {
  console.error('Failed to start HTTPS server for Payment service:', err);
  const FALLBACK = process.env.PAYMENT_ALLOW_FALLBACK_HTTP === 'true';
  if (FALLBACK) {
    app.listen(PORT, () => console.log(`Payment running (HTTP fallback) on ${PORT}`));
  } else {
    process.exit(1);
  }
}