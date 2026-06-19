import { prisma } from '../config/prisma'

export async function insertCert(
    userId: string,
    serialNumber: string,
    issuerDN: string,
    subjectDN: string,
    expireDate: Date,
    cert: string,
) {
    const newCert = await prisma.certs.create({
        data: {
            user_id: userId,
            serial_number: serialNumber,
            issuer_dn: issuerDN,
            subject_dn: subjectDN,
            cert: cert,
            expires_at: new Date(expireDate),
        },

        select: {
            cert: true
        }
    })

    return cert
}