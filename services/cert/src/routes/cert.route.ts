import { Router } from "express";

import { createCert } from "../controllers/cert.controller";

const router = Router()
router.post('/', createCert)

export default router