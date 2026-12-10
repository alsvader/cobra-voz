CREATE TYPE "public"."public_catalog_kind" AS ENUM('menu', 'catalog');--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "whatsapp_phone" text;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "menu_published_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "orders_paused_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "merchant_preferences" ADD COLUMN "public_catalog_kind" "public_catalog_kind" DEFAULT 'menu' NOT NULL;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "public_code" text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "whatsapp_phone" text;--> statement-breakpoint
ALTER TABLE "merchants" ADD CONSTRAINT "merchants_public_code_key" UNIQUE("public_code");--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_address_length" CHECK ("branches"."address" is null or char_length(btrim("branches"."address")) between 2 and 160);--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_whatsapp_phone" CHECK ("branches"."whatsapp_phone" is null or "branches"."whatsapp_phone" ~ '^[0-9]{10}$');--> statement-breakpoint
ALTER TABLE "merchants" ADD CONSTRAINT "merchants_public_code_token" CHECK ("merchants"."public_code" ~ '^[0-9a-f]{32}$');--> statement-breakpoint
ALTER TABLE "merchants" ADD CONSTRAINT "merchants_whatsapp_phone" CHECK ("merchants"."whatsapp_phone" is null or "merchants"."whatsapp_phone" ~ '^[0-9]{10}$');