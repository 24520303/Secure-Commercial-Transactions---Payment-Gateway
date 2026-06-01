import { Router } from "express";
import * as orderController from '../controllers/orderController'

const router = Router()
router.post('/checkout-session', orderController.createCheckoutSessionAndPaymentIntent)

export default router