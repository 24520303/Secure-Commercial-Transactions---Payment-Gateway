import { prisma } from "../config/prisma"
import { Prisma } from "@prisma/client"

export async function createReceipt(transactionId: string, buyerId: string, payload: Prisma.InputJsonValue) {
    const newReceipt = await prisma.receipts.create({
        data: {
            transaction_id: transactionId,
            buyer_id: buyerId,
            payload: payload
        },

        select: {
            id: true
        }
    })

    return newReceipt
}

/**
 * Lấy receipt cho merchant (Lấy hết)
 */
export async function getReceipts() {
    const receipts = await prisma.receipts.findMany({
        select: {
            id: true,
            transaction_id: true,
            buyer_id: true,
            payload: true,
            created_at: true,

            signatures: {

            }
        }
    })

    return receipts
}

/**
 * Lấy receipt cho mỗi customer
 */
export async function getCustomerReceipts(buyerId: string) {
    const receipts = await prisma.receipts.findMany({
        where: {
            buyer_id: buyerId
        },

        select: {
            id: true,
            transaction_id: true,
            payload: true,
            created_at: true,

            signatures: {

            }
        }
    })

    return receipts
}