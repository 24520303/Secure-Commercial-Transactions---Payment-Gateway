import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
dotenv.config()

import receiptRoute from './routes/receipt.route'
import * as receiptController from './controllers/receipt.controller'

const app = express()
app.use(express.json())

app.use(cors())

app.use('/api/receipts', receiptRoute)

// endpoint expected by frontend: POST /api/receipt/:id/sign
app.post('/api/receipt/:id/sign', receiptController.signReceipt)

app.listen(3001, () => {
    console.log(`Server is running on port 3001`)
})