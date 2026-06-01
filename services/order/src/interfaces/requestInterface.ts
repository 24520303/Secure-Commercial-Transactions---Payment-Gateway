import { Request } from "express"

export interface AuthRequest extends Request {
    headers: Request['headers'] & {
        'x-user-id'?: string
    }
}