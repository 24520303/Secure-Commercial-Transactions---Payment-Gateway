import {Request, Response} from 'express'

import {
    enrollWithCsr,
    getCertBySerial
} from '../services/ejbca.service'
import { insertCert, getCert } from '../services/cert.repository'


export async function createCert( req: Request, res: Response ) {
    try {
        const { id, csr } = req.body
        const cert = await enrollWithCsr(csr, id)
        const fullCert = await getCertBySerial(cert.data.serial_number)
        const certData = fullCert.data.certificates[0]
        await insertCert(
            id, 
            certData.serialNumber, 
            certData.issuerDN,
            certData.subjectDN,
            certData.expireDate,
            certData.base64Cert,
        )

        return res.status(200).json({
            message: 'Tạo certificate thành công!',
            certificate: certData.base64Cert
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'Lỗi server'
        })
    }
}

export async function getCertBySerialNumber( req: Request, res: Response ) {
    try {
        const serialNumber = req.params.serialNumber
        const cert = await getCert(serialNumber[0])


        return res.status(200).json({
            certificate: cert?.cert
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'Lỗi server'
        })
    }
}