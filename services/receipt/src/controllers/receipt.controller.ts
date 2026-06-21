import { Request, Response } from "express";

import * as receiptService from "../services/receipt.service";

export async function createReceipt( req: Request, res: Response ) {
    try {
        const { buyerId, transactionId, payload } = req.body
        await receiptService.createReceipt(transactionId, buyerId, payload)

        return res.status(201).json({
            message: 'Tạo receipt thành công!'
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'Lỗi server'
        })
    }
}

export async function getReceipts( req: Request, res: Response ) {
    try {
        const { userId, role } = req.body
        let receipts
        if (role === 'customer') {
            receipts = await receiptService.getCustomerReceipts(userId)
        } else {
            receipts = await receiptService.getReceipts()
        }

        return res.status(200).json({
            receipts
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'Lỗi server'
        })
    }
}

export async function signReceipt( req: Request, res: Response ) {
    try {
        const receiptId = req.params.id
        const { receipt, signedData, userId, role, serialNumber } = req.body

        if (!receiptId || !signedData || !userId || !role || !serialNumber) {
            return res.status(400).json({ message: 'Missing parameters' })
        }

        await receiptService.signReceipt(
            receiptId[0],
            userId,
            role,
            serialNumber,
            'RSASSA-PKCS1-v1_5-SHA256',
            signedData,
            receipt.payload
        )

        return res.status(200).json({ message: 'Signature accepted' })

    } catch (error:any) {
        console.log(error)
        return res.status(500).json({ message: error.message || 'Lỗi server' })
    }
}