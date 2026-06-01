import express, { Response, NextFunction } from 'express';
import proxy from 'express-http-proxy';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import https from 'https';
import fs from 'fs';

const app = express();
// app.use(cors({
//   origin: '*', // hoặc domain frontend cụ thể
//   allowedHeaders: ['Content-Type', 'Authorization'],
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
//   credentials: true,
// }));
app.use(cors())

const JWT_SECRET = process.env.JWT_SECRET || 'PhuongThanhDo_BiThuat_2026';

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth:8081';
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || 'https://order:8082';
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL || 'http://payment-orchestrator:8083';

// mTLS client agent for calling order service
let orderAgent: https.Agent | undefined;
if (process.env.ORDER_USE_MTLS === 'true') {
  try {
    const CERT_DIR = process.env.API_GATEWAY_CERT_DIR || '/app/certs';
    const key = fs.readFileSync(`${CERT_DIR}/api-gateway.key`);
    const cert = fs.readFileSync(`${CERT_DIR}/api-gateway.crt`);
    const ca = fs.readFileSync(`${CERT_DIR}/ca.crt`);
    orderAgent = new https.Agent({ key, cert, ca, rejectUnauthorized: true });
    console.log('API Gateway: mTLS agent for Order created');
  } catch (e) {
    console.warn('API Gateway: failed to create mTLS agent for Order, continuing without agent', e);
  }
}

// Middleware xác thực JWT tập trung tại Gateway
const validateAuth = (req: any, res: Response, next: NextFunction): any => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Không tìm thấy token xác thực. Truy cập bị từ chối!' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.headers['x-user-id'] = decoded.id; // Đính kèm userId giải mã được vào header nội bộ
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Token không hợp lệ hoặc đã hết hạn.' });
  }
};

// 1. Tuyến public (Auth): Chuyển tiếp thẳng không cần check token
app.use('/api/auth', proxy(AUTH_SERVICE_URL, {
  proxyReqPathResolver: (req) => `/api/auth${req.url}`
}));

// 2. Tuyến bảo mật (Order): Kiểm tra token trước khi chuyển tiếp kèm header x-user-id
app.use('/api/orders', validateAuth, proxy(ORDER_SERVICE_URL, {
  proxyReqPathResolver: (req) => `/api/orders${req.url}`,
  proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
    proxyReqOpts.headers['x-user-id'] = srcReq.headers['x-user-id'];
    if (orderAgent) {
      // attach TLS agent so node uses client cert when connecting
      (proxyReqOpts as any).agent = orderAgent;
    }
    return proxyReqOpts;
  }
}));

// 3. Tuyến bảo mật (Payment): Kiểm tra token tương tự
app.use('/api/payment', validateAuth, proxy(PAYMENT_SERVICE_URL, {
  proxyReqPathResolver: (req) => `/api/payment${req.url}`,
  proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
    proxyReqOpts.headers['x-user-id'] = srcReq.headers['x-user-id'];
    return proxyReqOpts;
  }
}));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`=== API GATEWAY đang chạy trên cổng ${PORT} ===`);
});