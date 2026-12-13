-- Safe, idempotent PostgreSQL migration for Multi-Salon SaaS schema
-- Preserves all existing tables, customers, admins, services, staff, bookings, wishlists, and refresh_tokens.

-- 1. Extend enum_admins_role with 'salon_admin' if the enum exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_admins_role') THEN
    ALTER TYPE "enum_admins_role" ADD VALUE IF NOT EXISTS 'salon_admin';
  END IF;
END $$;

-- 2. Create salon enums if missing
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_salons_status') THEN
    CREATE TYPE "enum_salons_status" AS ENUM ('pending', 'approved', 'rejected', 'suspended');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_salons_subscription_plan') THEN
    CREATE TYPE "enum_salons_subscription_plan" AS ENUM ('free_trial', 'basic', 'premium', 'enterprise');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_salons_subscription_status') THEN
    CREATE TYPE "enum_salons_subscription_status" AS ENUM ('trialing', 'active', 'inactive', 'expired', 'cancelled');
  END IF;
END $$;

-- 3. Create salons table if missing
CREATE TABLE IF NOT EXISTS "public"."salons" (
  "id" SERIAL PRIMARY KEY,
  "salon_code" VARCHAR(20) NOT NULL UNIQUE,
  "salon_name" VARCHAR(150) NOT NULL,
  "salon_slug" VARCHAR(180) NOT NULL UNIQUE,
  "owner_name" VARCHAR(100) NOT NULL,
  "email" VARCHAR(150) NOT NULL UNIQUE,
  "phone" VARCHAR(20) NOT NULL,
  "address" TEXT NOT NULL,
  "city" VARCHAR(100) NOT NULL,
  "state" VARCHAR(100) NOT NULL,
  "pincode" VARCHAR(20) NOT NULL,
  "logo" VARCHAR(255) NULL,
  "description" TEXT NULL,
  "status" "enum_salons_status" NOT NULL DEFAULT 'pending',
  "rejection_reason" TEXT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "subscription_plan" "enum_salons_subscription_plan" NOT NULL DEFAULT 'free_trial',
  "subscription_status" "enum_salons_subscription_status" NOT NULL DEFAULT 'trialing',
  "subscription_start_date" TIMESTAMPTZ NULL,
  "subscription_end_date" TIMESTAMPTZ NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Add salon_id columns safely if missing
ALTER TABLE IF EXISTS "public"."admins"
  ADD COLUMN IF NOT EXISTS "salon_id" INTEGER REFERENCES "public"."salons"("id") ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE IF EXISTS "public"."customers"
  ADD COLUMN IF NOT EXISTS "salon_id" INTEGER REFERENCES "public"."salons"("id") ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE IF EXISTS "public"."staffs"
  ADD COLUMN IF NOT EXISTS "salon_id" INTEGER REFERENCES "public"."salons"("id") ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE IF EXISTS "public"."services"
  ADD COLUMN IF NOT EXISTS "salon_id" INTEGER REFERENCES "public"."salons"("id") ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE IF EXISTS "public"."bookings"
  ADD COLUMN IF NOT EXISTS "salon_id" INTEGER REFERENCES "public"."salons"("id") ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE IF EXISTS "public"."wishlists"
  ADD COLUMN IF NOT EXISTS "salon_id" INTEGER REFERENCES "public"."salons"("id") ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE IF EXISTS "public"."refresh_tokens"
  ADD COLUMN IF NOT EXISTS "salon_id" INTEGER;

-- 5. Add indexes if missing
CREATE INDEX IF NOT EXISTS "idx_admins_salon_id" ON "public"."admins" ("salon_id");
CREATE INDEX IF NOT EXISTS "idx_customers_salon_id" ON "public"."customers" ("salon_id");
CREATE INDEX IF NOT EXISTS "idx_staffs_salon_id" ON "public"."staffs" ("salon_id");
CREATE INDEX IF NOT EXISTS "idx_staff_salon_active" ON "public"."staffs" ("salon_id", "is_active");
CREATE INDEX IF NOT EXISTS "idx_services_salon_id" ON "public"."services" ("salon_id");
CREATE INDEX IF NOT EXISTS "idx_services_salon_active" ON "public"."services" ("salon_id", "is_active");
CREATE INDEX IF NOT EXISTS "idx_bookings_salon_id" ON "public"."bookings" ("salon_id");
CREATE INDEX IF NOT EXISTS "idx_bookings_salon_date_status" ON "public"."bookings" ("salon_id", "booking_date", "status");
CREATE INDEX IF NOT EXISTS "idx_wishlists_salon_id" ON "public"."wishlists" ("salon_id");
CREATE INDEX IF NOT EXISTS "idx_wishlists_customer_salon" ON "public"."wishlists" ("customer_id", "salon_id");
CREATE INDEX IF NOT EXISTS "idx_refresh_tokens_salon_id" ON "public"."refresh_tokens" ("salon_id");
