CREATE TYPE "public"."reservation_status" AS ENUM('none', 'held', 'consumed', 'released');--> statement-breakpoint
CREATE TYPE "public"."sale_origin" AS ENUM('caja', 'menu');--> statement-breakpoint
ALTER TYPE "public"."payment_incident_type" ADD VALUE 'review_payment' BEFORE 'other';--> statement-breakpoint
CREATE TABLE "sale_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sale_order_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"name_snapshot" text NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price_cents" integer NOT NULL,
	"line_total_cents" integer NOT NULL,
	"track_stock" boolean NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "sale_lines_quantity_positive" CHECK ("sale_lines"."quantity" > 0),
	CONSTRAINT "sale_lines_unit_price_positive" CHECK ("sale_lines"."unit_price_cents" > 0),
	CONSTRAINT "sale_lines_total_matches" CHECK ("sale_lines"."line_total_cents" = "sale_lines"."quantity" * "sale_lines"."unit_price_cents"),
	CONSTRAINT "sale_lines_name_length" CHECK (char_length(btrim("sale_lines"."name_snapshot")) between 2 and 80)
);
--> statement-breakpoint
ALTER TABLE "sale_lines" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sale_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"merchant_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"charge_id" uuid,
	"origin" "sale_origin" DEFAULT 'caja' NOT NULL,
	"total_cents" integer NOT NULL,
	"reservation_status" "reservation_status" DEFAULT 'none' NOT NULL,
	"reservation_expires_at" timestamp with time zone,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sale_orders_merchant_idempotency_key" UNIQUE("merchant_id","idempotency_key"),
	CONSTRAINT "sale_orders_charge_id_key" UNIQUE("charge_id"),
	CONSTRAINT "sale_orders_total_positive" CHECK ("sale_orders"."total_cents" > 0),
	CONSTRAINT "sale_orders_held_has_expiry" CHECK ("sale_orders"."reservation_status" <> 'held' OR "sale_orders"."reservation_expires_at" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "sale_orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_sale_order_id_sale_orders_id_fk" FOREIGN KEY ("sale_order_id") REFERENCES "public"."sale_orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_charge_id_charges_id_fk" FOREIGN KEY ("charge_id") REFERENCES "public"."charges"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_branch_merchant_fkey" FOREIGN KEY ("branch_id","merchant_id") REFERENCES "public"."branches"("id","merchant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sale_lines_order_idx" ON "sale_lines" USING btree ("sale_order_id","position");--> statement-breakpoint
CREATE INDEX "sale_orders_reservation_idx" ON "sale_orders" USING btree ("reservation_status");--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public.sale_orders FROM anon, authenticated;
    REVOKE ALL ON TABLE public.sale_lines FROM anon, authenticated;
  END IF;
END $$;