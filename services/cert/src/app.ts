import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
dotenv.config()

import certRoute from './routes/cert.route'

const app = express()
app.use(express.json())

app.use(cors())

app.get('/cert/health', (req, res) => {
    res.status(200).json({ status: 'Cert: UP', timestamp: new Date().toISOString() });
})

app.use('/api/cert', certRoute)

app.listen(3000, () => {
    console.log(`Server is running on port 3000`)
})
