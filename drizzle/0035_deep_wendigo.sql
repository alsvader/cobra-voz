-- A single database allocator serves old and new application versions, fixtures,
-- and the backfill. The transaction lock serializes allocation across processes.
ALTER TABLE "merchants" ADD COLUMN "public_slug" text DEFAULT '' NOT NULL;--> statement-breakpoint
-- Keep collision lookups indexed during the backfill; the UNIQUE constraint
-- below supplies the permanent index once every merchant has a slug.
CREATE INDEX "merchants_public_slug_backfill_idx" ON "merchants" ("public_slug");--> statement-breakpoint
CREATE FUNCTION public.allocate_merchant_slug(business_name text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
  base text;
  candidate text;
  suffix integer := 1;
BEGIN
  PERFORM pg_advisory_xact_lock(1896234872, 1);
  base := lower(normalize(business_name, NFD));
  base := regexp_replace(base, '[̀-ͯ]', '', 'g');
  base := regexp_replace(base, '[^a-z0-9]+', '-', 'g');
  base := trim(both '-' from left(base, 80));
  IF base = '' THEN base := 'negocio'; END IF;
  candidate := base;
  WHILE candidate = 'og-unavailable' OR candidate ~ '^[0-9a-f]{32}$'
        OR EXISTS (SELECT 1 FROM public.merchants WHERE public_slug = candidate) LOOP
    suffix := suffix + 1;
    candidate := rtrim(left(base, 80 - length('-' || suffix::text)), '-') || '-' || suffix::text;
  END LOOP;
  RETURN candidate;
END;
$$;--> statement-breakpoint
CREATE FUNCTION public.assign_merchant_slug() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.public_slug IS NULL OR NEW.public_slug = '' THEN
    NEW.public_slug := public.allocate_merchant_slug(NEW.name);
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER merchants_assign_public_slug BEFORE INSERT ON public.merchants
FOR EACH ROW EXECUTE FUNCTION public.assign_merchant_slug();--> statement-breakpoint
DO $$
DECLARE merchant record;
BEGIN
  FOR merchant IN SELECT id, name FROM public.merchants ORDER BY created_at, id LOOP
    UPDATE public.merchants SET public_slug = public.allocate_merchant_slug(merchant.name) WHERE id = merchant.id;
  END LOOP;
END;
$$;--> statement-breakpoint
ALTER TABLE "merchants" ADD CONSTRAINT "merchants_public_slug_key" UNIQUE("public_slug");--> statement-breakpoint
DROP INDEX "merchants_public_slug_backfill_idx";--> statement-breakpoint
ALTER TABLE "merchants" ADD CONSTRAINT "merchants_public_slug_format" CHECK ("public_slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("public_slug") <= 80 AND "public_slug" !~ '^[0-9a-f]{32}$' AND "public_slug" <> 'og-unavailable');
