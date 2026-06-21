import { Router } from "express";

import { createCert, getCertBySerialNumber } from "../controllers/cert.controller";

const router = Router()
router.post('/', createCert)
router.get('/:serialNumber', getCertBySerialNumber)

export default router