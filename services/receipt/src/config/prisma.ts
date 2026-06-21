import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg';
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

const DB_USER = env("RECEIPT_DB_USER") ?? 'receipt'
const DB_PASSWORD = env("RECEIPT_DB_PASSWORD") ?? 'receipt'

const connectionString = `postgresql://${DB_USER}:${DB_PASSWORD}@localhost:5435/receipt_db`;

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

export { prisma }