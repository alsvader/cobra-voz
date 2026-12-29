ALTER TABLE "branches" ADD COLUMN "menu_delivery_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "menu_codi_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "menu_cash_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "menu_transfer_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "menu_transfer_instructions" text;--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "menu_reservation_minutes" integer DEFAULT 60 NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "transfer_instructions" text;--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_menu_reservation_minutes" CHECK ("branches"."menu_reservation_minutes" between 1 and 10080);--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_menu_transfer_instructions" CHECK ("branches"."menu_transfer_instructions" is null or char_length(btrim("branches"."menu_transfer_instructions")) between 1 and 1000);