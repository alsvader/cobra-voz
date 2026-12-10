ALTER TABLE "sale_orders" ADD COLUMN "customer_whatsapp" text;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "public_access_token" text;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_public_access_token_key" UNIQUE("public_access_token");--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_customer_whatsapp" CHECK ("sale_orders"."customer_whatsapp" is null or "sale_orders"."customer_whatsapp" ~ '^[0-9]{10}$');--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_public_access_token" CHECK ("sale_orders"."public_access_token" is null or "sale_orders"."public_access_token" ~ '^[0-9a-f]{32}$');--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_menu_has_contact" CHECK ("sale_orders"."origin" <> 'menu' or ("sale_orders"."customer_whatsapp" is not null and "sale_orders"."public_access_token" is not null));