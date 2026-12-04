ALTER TABLE "payment_links" ADD COLUMN "num_ref" integer;--> statement-breakpoint
CREATE INDEX "payment_links_num_ref_idx" ON "payment_links" USING btree ("num_ref");--> statement-breakpoint
ALTER TABLE "payment_links" ADD CONSTRAINT "payment_links_num_ref_max_7_digits" CHECK ("payment_links"."num_ref" IS NULL OR "payment_links"."num_ref" BETWEEN 0 AND 9999999);