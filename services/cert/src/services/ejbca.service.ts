import axios from "axios";
import https from "https"
import fs from "fs"

const httpsAgent = new https.Agent({
  // cert: fs.readFileSync(process.env.EJBCA_CLIENT_CERT_PATH ?? 'EJBCA_CLIENT_CERT_PATH'),
  // key: fs.readFileSync(process.env.EJBCA_CLIENT_KEY_PATH ?? 'EJBCA_CLIENT_KEY_PATH'),
  // ca: fs.readFileSync(process.env.EJBCA_CA_CERT_PATH ?? 'EJBCA_CA_CERT_PATH'),
  pfx: fs.readFileSync(process.env.EJBCA_PFX_CERT_PATH!),
  passphrase: process.env.EJBCA_PFX_PASSPHRASE!,
  rejectUnauthorized: true,
});

const client = axios.create({
  baseURL: process.env.EJBCA_URL ?? 'EJBCA_URL',
  httpsAgent,
  headers: { 'Content-Type': 'application/json' },
});

export async function enrollWithCsr(
  csr: string, 
  username: string,
) {
  const res = await client.post('/v1/certificate/pkcs10enroll', {
    certificate_request: csr,
    certificate_profile_name: "ENDUSER",
    end_entity_profile_name: "UserProfile",
    certificate_authority_name: "SCTAPG INTERMEDIATE CA",
    username: username
  })

  return res
}

export async function getCertBySerial(serialNumber: string) {
  const res = await client.post('/v2/certificate/search', {
    pagination: {
      page_size: 1,
      current_page: 1
    },
    criteria: [
      {
        property: "QUERY",
        value: serialNumber,
        operation: "EQUAL"
      }
    ]
  })

  return res
}
