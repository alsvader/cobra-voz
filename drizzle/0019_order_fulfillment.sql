CREATE TYPE "public"."fulfillment_status" AS ENUM('pending', 'confirmed', 'preparing', 'ready', 'delivered');--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "fulfillment_status" "fulfillment_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "preparing_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "ready_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "delivered_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_fulfillment_times" CHECK ((
        "sale_orders"."fulfillment_status" = 'pending'
        and "sale_orders"."confirmed_at" is null
        and "sale_orders"."preparing_at" is null
        and "sale_orders"."ready_at" is null
        and "sale_orders"."delivered_at" is null
      ) or (
        "sale_orders"."fulfillment_status" = 'confirmed'
        and "sale_orders"."confirmed_at" is not null
        and "sale_orders"."preparing_at" is null
        and "sale_orders"."ready_at" is null
        and "sale_orders"."delivered_at" is null
      ) or (
        "sale_orders"."fulfillment_status" = 'preparing'
        and "sale_orders"."confirmed_at" is not null
        and "sale_orders"."preparing_at" is not null
        and "sale_orders"."ready_at" is null
        and "sale_orders"."delivered_at" is null
      ) or (
        "sale_orders"."fulfillment_status" = 'ready'
        and "sale_orders"."confirmed_at" is not null
        and "sale_orders"."ready_at" is not null
        and "sale_orders"."delivered_at" is null
      ) or (
        "sale_orders"."fulfillment_status" = 'delivered'
        and "sale_orders"."confirmed_at" is not null
        and "sale_orders"."ready_at" is not null
        and "sale_orders"."delivered_at" is not null
      ));