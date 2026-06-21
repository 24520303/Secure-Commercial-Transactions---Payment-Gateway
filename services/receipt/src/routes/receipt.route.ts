import { Router } from "express";

import * as recetiptControler from '../controllers/receipt.controller'

const router = Router()
router.post('/', recetiptControler.createReceipt)
router.post('/get', recetiptControler.getReceipts)

export default router