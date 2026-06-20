import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
dotenv.config()

import receiptRoute from './routes/receipt.route'

const app = express()
app.use(express.json())

app.use(cors())

app.use('/api/receipt', receiptRoute)

app.listen(3001, () => {
    console.log(`Server is running on port 3001`)
})