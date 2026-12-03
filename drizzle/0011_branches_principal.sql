CREATE TABLE "branches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"merchant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "branches_id_merchant_id_key" UNIQUE("id","merchant_id"),
	CONSTRAINT "branches_name_length" CHECK (char_length(btrim("branches"."name")) between 2 and 80)
);
--> statement-breakpoint
ALTER TABLE "branches" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "counter_qrs" DROP CONSTRAINT "counter_qrs_merchant_id_key";--> statement-breakpoint
ALTER TABLE "merchant_users" ADD COLUMN "branch_id" uuid;--> statement-breakpoint
ALTER TABLE "charges" ADD COLUMN "branch_id" uuid;--> statement-breakpoint
ALTER TABLE "counter_qrs" ADD COLUMN "branch_id" uuid;--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "branches_merchant_name_key" ON "branches" USING btree ("merchant_id",lower(btrim("name")));--> statement-breakpoint
INSERT INTO "branches" ("merchant_id", "name")
SELECT "id", 'Principal' FROM "merchants";--> statement-breakpoint
UPDATE "charges" AS charge
SET "branch_id" = branch."id"
FROM "branches" AS branch
WHERE branch."merchant_id" = charge."merchant_id"
  AND branch."name" = 'Principal';--> statement-breakpoint
UPDATE "counter_qrs" AS qr
SET "branch_id" = branch."id"
FROM "branches" AS branch
WHERE branch."merchant_id" = qr."merchant_id"
  AND branch."name" = 'Principal';--> statement-breakpoint
UPDATE "merchant_users" AS member
SET "branch_id" = branch."id"
FROM "branches" AS branch
WHERE branch."merchant_id" = member."merchant_id"
  AND branch."name" = 'Principal';--> statement-breakpoint
ALTER TABLE "merchant_users" ALTER COLUMN "branch_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "charges" ALTER COLUMN "branch_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "counter_qrs" ALTER COLUMN "branch_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "merchant_users" ADD CONSTRAINT "merchant_users_branch_merchant_fkey" FOREIGN KEY ("branch_id","merchant_id") REFERENCES "public"."branches"("id","merchant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charges" ADD CONSTRAINT "charges_branch_merchant_fkey" FOREIGN KEY ("branch_id","merchant_id") REFERENCES "public"."branches"("id","merchant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "counter_qrs" ADD CONSTRAINT "counter_qrs_branch_merchant_fkey" FOREIGN KEY ("branch_id","merchant_id") REFERENCES "public"."branches"("id","merchant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "counter_qrs" ADD CONSTRAINT "counter_qrs_branch_id_key" UNIQUE("branch_id");