import { Response } from "express";

import * as checkoutService from '../services/checkoutService'
import * as orderService from '../services/orderService'
import { createCheckoutSessionSchema } from "../schemas/checkoutSchema";
import { AuthRequest } from "../interfaces/requestInterface";

export const createCheckoutSessionAndPaymentIntent = async ( req: AuthRequest, res: Response ) => {
    try {
        const checkoutSessionData = createCheckoutSessionSchema.parse(req.body)
        const buyerId = req.headers['x-user-id']!;

        const checkoutSession = await checkoutService.createCheckoutSeesion(buyerId, checkoutSessionData)

        const paymentIntent = await checkoutService.callCreatePaymentIntent(checkoutSession.id)

        return res.status(201).json({
            message: 'Tạo Checkout session thành công!',
            checkoutSessionId: checkoutSession.id,
            totalAmount: Number(checkoutSession.total_amount),
            clientSecret: paymentIntent.clientSecret,
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'Lỗi server.'
        })
    }
}

// export const handlePaymentCall = async ( req: Request, res: Response ) => {
//     try {
//         const 

//     } catch (error) {
        
//     }
// }