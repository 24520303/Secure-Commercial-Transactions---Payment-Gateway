"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPaymentIntentSchema = void 0;
const zod_1 = require("zod");
exports.createPaymentIntentSchema = zod_1.z.object({
    userId: zod_1.z.string(),
    checkoutSessionId: zod_1.z.string(),
    amount: zod_1.z.number().int().positive(),
    currency: zod_1.z.string(),
    sellerBreakdowns: zod_1.z.object({
        stripeAccountId: zod_1.z.string(),
        amount: zod_1.z.number().int().positive(),
    }).array()
});
