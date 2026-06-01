import express from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import https from 'https'
import fs from 'fs'
dotenv.config()

import orderRoute from './routes/orderRoute'

const app = express();
app.use(express.json());

app.use(cors())



app.use('/api/orders', orderRoute)

app.get('/api/orders/health', (req, res) => {
  res.status(200).json({ status: 'Order: UP', timestamp: new Date().toISOString() });
});

const PORT = Number(process.env.PORT) || 8082;
const CERT_DIR = process.env.ORDER_CERT_DIR || '/app/certs';
const REQUIRE_CLIENT_CERT = process.env.ORDER_REQUIRE_CLIENT_CERT ?? 'true';

function checkClientCertMiddleware(req: any, res: any, next: any) {
  if (REQUIRE_CLIENT_CERT === 'false') return next();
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

app.use(checkClientCertMiddleware);

// Create HTTPS server with mTLS enforced
try {
  const key = fs.readFileSync(`${CERT_DIR}/order.key`);
  const cert = fs.readFileSync(`${CERT_DIR}/order.crt`);
  const ca = fs.readFileSync(`${CERT_DIR}/ca.crt`);

  const server = https.createServer({
    key,
    cert,
    ca,
    requestCert: true,
    rejectUnauthorized: true,
  }, app);

  server.listen(PORT, () => {
    console.log(`Service Order (mTLS) running on port ${PORT}`);
  });
} catch (err) {
  console.error('Failed to start HTTPS server for Order service:', err);
  const FALLBACK = process.env.ORDER_ALLOW_FALLBACK_HTTP === 'true';
  if (FALLBACK) {
    app.listen(PORT, () => console.log(`Order running (HTTP fallback) on ${PORT}`));
  } else {
    process.exit(1);
  }
}
