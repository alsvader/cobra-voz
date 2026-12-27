CREATE TABLE "menu_manual_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sale_order_id" uuid NOT NULL,
	"amount_cents" integer NOT NULL,
	"method" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "menu_manual_payments_order_key" UNIQUE("sale_order_id","idempotency_key"),
	CONSTRAINT "menu_manual_payments_amount" CHECK ("menu_manual_payments"."amount_cents" > 0),
	CONSTRAINT "menu_manual_payments_method" CHECK ("menu_manual_payments"."method" in ('cash', 'transfer'))
);
--> statement-breakpoint
ALTER TABLE "menu_manual_payments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "payment_method" text DEFAULT 'codi' NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "delivery_method" text DEFAULT 'pickup' NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "delivery_address" text;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "delivery_fee_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "suggested_deposit_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "menu_manual_payments" ADD CONSTRAINT "menu_manual_payments_sale_order_id_sale_orders_id_fk" FOREIGN KEY ("sale_order_id") REFERENCES "public"."sale_orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_payment_method" CHECK ("sale_orders"."payment_method" in ('codi', 'cash', 'transfer'));--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_delivery_method" CHECK ("sale_orders"."delivery_method" in ('pickup', 'delivery'));--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_delivery_address" CHECK ("sale_orders"."delivery_method" <> 'delivery' or ("sale_orders"."delivery_address" is not null and length(btrim("sale_orders"."delivery_address")) between 2 and 500));--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_delivery_fee" CHECK ("sale_orders"."delivery_fee_cents" >= 0 and "sale_orders"."delivery_fee_cents" <= "sale_orders"."total_cents");--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_deposit" CHECK ("sale_orders"."suggested_deposit_cents" >= 0 and "sale_orders"."suggested_deposit_cents" <= "sale_orders"."total_cents");