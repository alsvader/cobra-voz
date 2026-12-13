CREATE TABLE "product_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"merchant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_categories_id_merchant_id_key" UNIQUE("id","merchant_id"),
	CONSTRAINT "product_categories_name_length" CHECK (char_length(btrim("product_categories"."name")) between 1 and 40)
);
--> statement-breakpoint
ALTER TABLE "product_categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
INSERT INTO "product_categories" ("merchant_id", "name")
SELECT DISTINCT ON ("merchant_id", lower(btrim("category")))
	"merchant_id",
	btrim("category")
FROM "products"
ORDER BY
	"merchant_id",
	lower(btrim("category")),
	btrim("category") COLLATE "C";--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "category_id" uuid;--> statement-breakpoint
UPDATE "products" AS "product"
SET "category_id" = "category"."id"
FROM "product_categories" AS "category"
WHERE "category"."merchant_id" = "product"."merchant_id"
	AND lower(btrim("category"."name")) = lower(btrim("product"."category"));--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "category_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT "products_category_length";--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "category";--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_categories_merchant_id_idx" ON "product_categories" USING btree ("merchant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_categories_merchant_name_key" ON "product_categories" USING btree ("merchant_id",lower(btrim("name")));--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_merchant_fkey" FOREIGN KEY ("category_id","merchant_id") REFERENCES "public"."product_categories"("id","merchant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "products_category_id_idx" ON "products" USING btree ("category_id");--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
		REVOKE ALL ON TABLE public.product_categories FROM anon, authenticated;
	END IF;
END $$;
