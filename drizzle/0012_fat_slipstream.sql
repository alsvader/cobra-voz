ALTER TABLE "branches" ADD COLUMN "is_initial" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "disabled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "disabled_at" timestamp with time zone;--> statement-breakpoint
UPDATE "branches" SET "is_initial" = true WHERE "name" = 'Principal';--> statement-breakpoint
UPDATE "branches" AS branch
SET "is_initial" = true
WHERE branch."id" IN (
  SELECT DISTINCT ON ("merchant_id") "id"
  FROM "branches"
  WHERE "merchant_id" NOT IN (
    SELECT "merchant_id" FROM "branches" WHERE "is_initial" = true
  )
  ORDER BY "merchant_id", "created_at", "id"
);--> statement-breakpoint
CREATE UNIQUE INDEX "branches_one_initial_per_merchant" ON "branches" USING btree ("merchant_id") WHERE "branches"."is_initial" = true;