ALTER TYPE "public"."sale_origin" ADD VALUE 'comanda_caja';--> statement-breakpoint
ALTER TABLE "sale_orders" DROP CONSTRAINT "sale_orders_payment_method";--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_payment_method" CHECK ("sale_orders"."payment_method" in ('codi', 'cash', 'transfer', 'pending'));