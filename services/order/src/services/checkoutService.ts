import axios from 'axios';
import https from 'https';
import fs from 'fs';

import { prisma } from "../config/prisma"

export const createCheckoutSeesion = async (
    buyerId: string,
    orderItems: {
        productId: string,
        quantity: number
    }[]
) => {   
    const cartSnapshot = await prisma.$transaction(async(tx) => {
        let totalAmount = 0
        let cartData: {
            productId: string,
            quantity: number,
            amount: number
        }[] = []

        for (const orderItem of orderItems) {
            const updatedProducts = await tx.products.updateManyAndReturn({
                where: {
                    id: orderItem.productId,
                    stock_quantity: {gte: orderItem.quantity}
                },

                data: {
                    stock_quantity: orderItem.quantity,
                    updated_at: new Date(),
                },

                select: {
                    price: true
                },
            })

            const updatedProduct = updatedProducts[0]
            if (!updatedProduct) { 
                throw new Error(`Sản phẩm ${orderItem.productId} không tồn tại hoặc không đủ hàng.`); 
            }

            const amount = orderItem.quantity * updatedProduct.price
            totalAmount += amount
            cartData.push({
                productId: orderItem.productId,
                quantity: orderItem.quantity,
                amount: amount,
            })
        }

        return {
            totalAmount: totalAmount,
            cartData: cartData
        }
    })

    const checkoutSession = await prisma.checkout_sessions.create({
        data: {
            buyer_id: buyerId,
            total_amount: cartSnapshot.totalAmount,
            currency: 'vnd',
            status: 'pending',
            cart_snapshot: cartSnapshot.cartData,
            expires_at: new Date(Date.now() + 15 * 60 * 1000)
        },

        select: {
            id: true,
            total_amount: true
        }
    })

    if (!checkoutSession) {
        throw new Error ('Tạo Checkout sesion thất bại.')
    }

    return checkoutSession
}

// Khởi tạo 1 lần ở ngoài function, không tạo lại mỗi request
let paymentHttpsAgent: https.Agent | undefined;

if (process.env.ORDER_PAYMENT_USE_MTLS === 'true') {
    const CERT_DIR = process.env.ORDER_CERT_DIR || '/app/certs';
    paymentHttpsAgent = new https.Agent({
        key:  fs.readFileSync(`${CERT_DIR}/order.key`),
        cert: fs.readFileSync(`${CERT_DIR}/order.crt`),
        ca:   fs.readFileSync(`${CERT_DIR}/ca.crt`),
        rejectUnauthorized: true,
    });
}

export const callCreatePaymentIntent = async (checkoutSessionId: string) => {
    const checkoutSession = await prisma.checkout_sessions.findFirst({
        where: {id: checkoutSessionId}
    })

    if (!checkoutSession) {
        throw new Error ('Không tìm thấy Checkout sesion.')
    }

    const data = {
        userId: checkoutSession.buyer_id,
        checkoutSessionId: checkoutSession.id,
        amount: Math.floor(Number(checkoutSession.total_amount)),
        currency: checkoutSession.currency,
        cartSnapshot: checkoutSession.cart_snapshot
    }

    // Gọi sang payment service with mTLS
    try {
        // Create HTTPS agent with client certs if payment uses HTTPS
        const paymentUrl = process.env.PAYMENT_SERVICE_URL || 'https://payment-orchestrator:8083';

        try {
            const response = await axios.post(
                `${paymentUrl}/api/payment/payment-intent`,
                data,
                {
                    headers: { 'Content-Type': 'application/json' },
                    httpsAgent: paymentHttpsAgent,  // ← axios dùng httpsAgent, không phải agent
                }
            );

            return response.data
        } catch (error) {
            console.log(error)
            throw new Error('Gọi API tạo Payment intent thất bại!')
        }
    } catch (err) {
        console.error('Error calling payment service:', err);
        throw new Error('Gọi API tạo Payment intent thất bại!')
    }
}

export const updateCheckoutSessionStatus = async (checkouSessionId: string, status: string) => {
    const updatedCheckoutSession = await prisma.checkout_sessions.update({
        where: {
            id: checkouSessionId,
            status: {not: 'paid'}
        },
        
        data: {
            status: (status || 'canceled') as any
        },

        select: {
            id: true
        }
    })

    if (!updatedCheckoutSession) {
        throw new Error ('Không thấy Checkout sesion')
    }
}