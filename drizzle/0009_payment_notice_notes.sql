ALTER TABLE "payments" ADD COLUMN "concept" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "num_ref" integer;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_concept_length" CHECK ("payments"."concept" IS NULL OR char_length("payments"."concept") BETWEEN 1 AND 140);--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_num_ref_max_7_digits" CHECK ("payments"."num_ref" IS NULL OR "payments"."num_ref" BETWEEN 0 AND 9999999);