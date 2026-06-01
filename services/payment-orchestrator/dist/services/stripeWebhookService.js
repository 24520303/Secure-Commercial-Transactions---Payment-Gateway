"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleStripeWebhook = exports.constructEvent = void 0;
const stripe_1 = require("../config/stripe");
const prisma_1 = require("../config/prisma");
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL;
const constructEvent = (payload, signature, endpointSecret) => {
    return stripe_1.stripe.webhooks.constructEvent(payload, signature, endpointSecret);
};
exports.constructEvent = constructEvent;
/**
 * Xử lý Stripe webhook
 */
const handleStripeWebhook = async (event) => {
    switch (event.type) {
        case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object;
            // Cập nhật transaction
            const updatedTransaction = await prisma_1.prisma.payment_transactions.update({
                where: {
                    stripe_payment_intent_id: paymentIntent.id,
                },
                data: {
                    status: 'succeeded',
                },
                select: {
                    id: true,
                    checkout_session_id: true
                }
            });
            // Gọi Order service để tạo order
            const data = {
                transactionId: updatedTransaction.id,
                checkoutSessionId: updatedTransaction.checkout_session_id
            };
            const response = await fetch(`${PAYMENT_SERVICE_URL}/api/orders/handlePayment`, {
                method: "POST",
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });
            break;
        }
        case 'payment_intent.payment_failed': {
            const paymentIntent = event.data.object;
            // Cập nhật transaction
            await prisma_1.prisma.payment_transactions.update({
                where: {
                    stripe_payment_intent_id: paymentIntent.id,
                },
                data: {
                    status: 'failed',
                }
            });
            break;
        }
        default: {
            console.log(event.type);
        }
    }
};
exports.handleStripeWebhook = handleStripeWebhook;
