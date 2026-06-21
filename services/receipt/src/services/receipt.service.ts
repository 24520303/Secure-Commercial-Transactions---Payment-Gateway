import { prisma } from "../config/prisma"
import { Prisma } from "@prisma/client"
import axios from 'axios'
import crypto from 'crypto'

export async function createReceipt(transactionId: string, buyerId: string, payload: any) {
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

/**
 * Verify signature against cert fetched from cert service and insert signature record
 */
export async function signReceipt(
    receiptId: string,
    signerId: string,
    role: string,
    serialNumber: string,
    algorithm: string,
    signedDataB64: string,
    receiptPayload: any
) {
    // fetch cert from cert service (try possible paths)
    let certRes
    try {
        certRes = await axios.get(`http://localhost:3000/api/cert/${encodeURIComponent(serialNumber)}`)
    } catch (e) {
        try {
            certRes = await axios.get(`http://localhost:3000/api/certs/${encodeURIComponent(serialNumber)}`)
        } catch (err) {
            throw new Error('Unable to fetch certificate from cert service')
        }
    }

    const certData = certRes?.data?.certificate
    if (!certData) throw new Error('Certificate not found')

    // certData may be PEM already or base64 DER. Ensure PEM format
    let pem = String(certData)
    if (!pem.includes('-----BEGIN')) {
        // assume base64 DER
        const wrapped = pem.match(/.{1,64}/g)?.join('\n') || pem
        pem = `-----BEGIN CERTIFICATE-----\n${wrapped}\n-----END CERTIFICATE-----`;
    }

    // prepare verifier
    const verify = crypto.createVerify('sha256')
    const payloadStr = JSON.stringify(receiptPayload)
    verify.update(payloadStr)
    verify.end()

    const signature = Buffer.from(signedDataB64, 'base64')
    const ok = verify.verify(pem, signature)
    if (!ok) throw new Error('Signature verification failed')

    // insert signature record into DB
    const newSig = await prisma.receipts_signatures.create({
        data: {
            receipt_id: receiptId,
            signer_id: signerId,
            role: role as any,
            serial_number: serialNumber,
            algorithm: algorithm || 'RSASSA-PKCS1-v1_5-SHA256'
        }
    })

    return newSig
}