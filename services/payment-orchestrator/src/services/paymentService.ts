import { stripe } from '../config/stripe'
import axios from 'axios';
import https from 'https';
import fs from 'fs';

import { createPaymentIntentSchema } from '../schemas/paymentSchema';
import { prisma } from '../config/prisma'

export const createPaymentIntent = async ( data: createPaymentIntentSchema ) => {
    // Kiểm tra transaction đã tồn tại chưa
    const existedTransacion = await prisma.payment_transactions.findFirst({
        where: {
            checkout_session_id: data.checkoutSessionId,
            status: { in: ['draft', 'processing', 'requires_action', 'requires_payment_method'] }
        },
        
        select: {
            id: true,
            stripe_payment_intent_id: true
        }
    })

    if (existedTransacion) {
        const paymentIntent = await stripe.paymentIntents.retrieve(
            existedTransacion.stripe_payment_intent_id || 'picoCTF{phumg_th4nk_D0}'
        )

        return paymentIntent
    }

    // Tạo transaction
    const paymentTransaction = await prisma.payment_transactions.create({
        data: {
            userId: data.userId,
            checkout_session_id: data.checkoutSessionId,
            amount: data.amount,
            currency: data.currency,
            status: 'draft',
            idempotency_key: data.checkoutSessionId
        },

        select: {
            id: true
        }
    })

    if (!paymentTransaction) {
        throw new Error ('Tạo Transaction thất bại.')
    }

    // Tạo payment intent
    const paymentIntent = await stripe.paymentIntents.create(
        {
            amount: data.amount,
            currency: data.currency,
            metadata: {
                userId: data.userId,
                checkoutSessionId: data.checkoutSessionId,
                paymentTransactionId: paymentTransaction.id,
                sellerBreakdowns: data.sellerBreakdowns.join(',')
            },
            automatic_payment_methods: { enabled: true },
        },

        {
            idempotencyKey: data.checkoutSessionId
        }

    )

    await prisma.payment_transactions.update({
        where: {
            id: paymentTransaction.id
        },

        data: {            
            stripe_payment_intent_id: paymentIntent.id,
            status: 'requires_payment_method',
        }
    })
    
    return paymentIntent;
}


let paymentHttpsAgent: https.Agent | undefined;
if (process.env.ORDER_PAYMENT_USE_MTLS === 'true') {
    const CERT_DIR = process.env.ORDER_CERT_DIR || '/app/certs';
    paymentHttpsAgent = new https.Agent({
        key:  fs.readFileSync(`${CERT_DIR}/payment.key`),
        cert: fs.readFileSync(`${CERT_DIR}/payment.crt`),
        ca:   fs.readFileSync(`${CERT_DIR}/ca.crt`),
        rejectUnauthorized: true,
    });
}

export const callUpdateCheckoutSession = async (checkoutSessionId: string, transactionStatus: string) => {
    const data = {
        checkoutSessionId: checkoutSessionId,
        transactionStatus: transactionStatus
    }

    try {
        const orderUrl = process.env.PAYMENT_SERVICE_URL || 'https://order:8082'
        const response = await axios.post(
            `${orderUrl}/api/payment/payment-intent`,
            data,
            {
                headers: { 'Content-Type': 'application/json' },
                httpsAgent: paymentHttpsAgent,  // ← axios dùng httpsAgent, không phải agent
            }
        );

        return true

    } catch (error) {
        console.log(error)
        throw new Error('Gọi API cập nhật Order thất bại!')
    }
}