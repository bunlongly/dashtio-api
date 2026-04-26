import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  NODE_ENV:             z.enum(["development", "production", "test"]).default("development"),
  PORT:                 z.string().default("5000"),
  DATABASE_URL:         z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET:           z.string().min(32, "JWT_SECRET must be at least 32 chars"),
  JWT_EXPIRES_IN:       z.string().default("7d"),
  AWS_REGION:           z.string().default("ap-southeast-1"),
  AWS_ACCESS_KEY_ID:    z.string().min(1, "AWS_ACCESS_KEY_ID is required"),
  AWS_SECRET_ACCESS_KEY:z.string().min(1, "AWS_SECRET_ACCESS_KEY is required"),
  AWS_S3_BUCKET:        z.string().min(1, "AWS_S3_BUCKET is required"),
  CORS_ORIGIN:          z.string().default("http://localhost:3001"),
  FIREBASE_PROJECT_ID:    z.string().min(1, "FIREBASE_PROJECT_ID is required"),
  FIREBASE_CLIENT_EMAIL:  z.string().min(1, "FIREBASE_CLIENT_EMAIL is required"),
  FIREBASE_PRIVATE_KEY:   z.string().min(1, "FIREBASE_PRIVATE_KEY is required"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
