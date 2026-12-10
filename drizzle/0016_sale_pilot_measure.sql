ALTER TABLE "sale_orders" ADD COLUMN "cart_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD COLUMN "price_corrections" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_orders" ADD CONSTRAINT "sale_orders_price_corrections_nonnegative" CHECK ("sale_orders"."price_corrections" >= 0);--> statement-breakpoint
-- Bucket privado de fotos. Solo se crea si Storage ya está encendido.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    BEGIN
      INSERT INTO storage.buckets (id, name, public)
      VALUES ('product-photos', 'product-photos', false)
      ON CONFLICT (id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'No se creó el bucket product-photos: %', SQLERRM;
    END;
  END IF;
END $$;