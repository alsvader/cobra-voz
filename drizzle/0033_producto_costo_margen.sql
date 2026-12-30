ALTER TABLE "products" ADD COLUMN "cost_cents" integer;--> statement-breakpoint
ALTER TABLE "sale_lines" ADD COLUMN "unit_cost_cents" integer;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_cost_non_negative" CHECK ("products"."cost_cents" is null or ("products"."cost_cents" >= 0 and "products"."cost_cents" <= 99999999));--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_unit_cost_non_negative" CHECK ("sale_lines"."unit_cost_cents" is null or ("sale_lines"."unit_cost_cents" >= 0 and "sale_lines"."unit_cost_cents" <= 99999999));