"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const cors_1 = __importDefault(require("cors"));
const https_1 = __importDefault(require("https"));
const fs_1 = __importDefault(require("fs"));
dotenv_1.default.config();
const paymentRoute_1 = __importDefault(require("./routes/paymentRoute"));
const stripeWebhookRoute_1 = __importDefault(require("./routes/stripeWebhookRoute"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use('/api/stripe-webhook', stripeWebhookRoute_1.default);
app.use(express_1.default.json());
// mTLS should only be required for internal payment routes.
// Stripe webhook calls must be accepted without client certificate.
const PAYMENT_REQUIRE_CLIENT_CERT = process.env.PAYMENT_REQUIRE_CLIENT_CERT ?? 'true';
function checkClientCertMiddleware(req, res, next) {
    if (PAYMENT_REQUIRE_CLIENT_CERT === 'false')
        return next();
    const sock = req.socket;
    if (!sock || !sock.authorized) {
        return res.status(401).json({ error: 'Client certificate required or not authorized' });
    }
    try {
        const peer = sock.getPeerCertificate && sock.getPeerCertificate();
        if (peer && peer.subject) {
            req.clientCertSubject = peer.subject;
        }
    }
    catch (e) { }
    return next();
}
app.use('/api/payment', checkClientCertMiddleware);
app.use('/api/payment/', paymentRoute_1.default);
app.get('/', (req, res) => {
    res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
});
const PORT = Number(process.env.PORT) || 8083;
const CERT_DIR = process.env.PAYMENT_CERT_DIR || '/app/certs';
// Create HTTPS server; allow unauthenticated TLS connections and enforce mTLS per-route.
try {
    const key = fs_1.default.readFileSync(`${CERT_DIR}/payment.key`);
    const cert = fs_1.default.readFileSync(`${CERT_DIR}/payment.crt`);
    const ca = fs_1.default.readFileSync(`${CERT_DIR}/ca.crt`);
    const server = https_1.default.createServer({
        key,
        cert,
        ca,
        requestCert: true,
        rejectUnauthorized: false,
    }, app);
    server.listen(PORT, () => {
        console.log(`Service Payment Orchestrator (mTLS) running on port ${PORT}`);
    });
}
catch (err) {
    console.error('Failed to start HTTPS server for Payment service:', err);
    const FALLBACK = process.env.PAYMENT_ALLOW_FALLBACK_HTTP === 'true';
    if (FALLBACK) {
        app.listen(PORT, () => console.log(`Payment running (HTTP fallback) on ${PORT}`));
    }
    else {
        process.exit(1);
    }
}
