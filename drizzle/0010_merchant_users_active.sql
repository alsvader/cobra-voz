ALTER TABLE "merchant_users" DROP CONSTRAINT "merchant_users_user_id_key";--> statement-breakpoint
ALTER TABLE "merchant_users" ADD COLUMN "is_active" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "merchant_users_one_active_per_user" ON "merchant_users" USING btree ("user_id") WHERE "merchant_users"."is_active" = true;--> statement-breakpoint
ALTER TABLE "merchant_users" ADD CONSTRAINT "merchant_users_user_id_merchant_id_key" UNIQUE("user_id","merchant_id");--> statement-breakpoint
UPDATE "merchant_users" SET "is_active" = true;