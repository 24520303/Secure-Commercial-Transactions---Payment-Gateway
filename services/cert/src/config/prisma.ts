import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg';
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

const CERT_DB_USER = env("CERT_DB_USER")
const CERT_DB_PASSWORD = env("CERT_DB_PASSWORD")

const connectionString = `postgresql://${CERT_DB_USER}:${CERT_DB_PASSWORD}@localhost:5434/cert_db`;

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

export { prisma }