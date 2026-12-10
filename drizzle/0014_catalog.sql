CREATE TYPE "public"."offer_availability" AS ENUM('available', 'sold_out');--> statement-breakpoint
CREATE TYPE "public"."product_kind" AS ENUM('item', 'bundle');--> statement-breakpoint
CREATE TABLE "branch_offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"merchant_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"availability" "offer_availability" DEFAULT 'available' NOT NULL,
	"price_cents_override" integer,
	"track_stock" boolean DEFAULT false NOT NULL,
	"quantity_on_hand" integer,
	"quantity_reserved" integer DEFAULT 0 NOT NULL,
	"visible_publicly" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "branch_offers_product_branch_key" UNIQUE("product_id","branch_id"),
	CONSTRAINT "branch_offers_id_merchant_id_key" UNIQUE("id","merchant_id"),
	CONSTRAINT "branch_offers_price_override_positive" CHECK ("branch_offers"."price_cents_override" is null or ("branch_offers"."price_cents_override" > 0 and "branch_offers"."price_cents_override" <= 99999999)),
	CONSTRAINT "branch_offers_stock_shape" CHECK ((
        "branch_offers"."track_stock" = false
        and "branch_offers"."quantity_on_hand" is null
        and "branch_offers"."quantity_reserved" = 0
      ) or (
        "branch_offers"."track_stock" = true
        and "branch_offers"."quantity_on_hand" is not null
        and "branch_offers"."quantity_on_hand" >= 0
        and "branch_offers"."quantity_reserved" >= 0
        and "branch_offers"."quantity_reserved" <= "branch_offers"."quantity_on_hand"
      ))
);
--> statement-breakpoint
ALTER TABLE "branch_offers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"merchant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"description" text,
	"base_price_cents" integer NOT NULL,
	"photo_object_key" text,
	"kind" "product_kind" DEFAULT 'item' NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_id_merchant_id_key" UNIQUE("id","merchant_id"),
	CONSTRAINT "products_name_length" CHECK (char_length(btrim("products"."name")) between 2 and 80),
	CONSTRAINT "products_category_length" CHECK (char_length(btrim("products"."category")) between 1 and 40),
	CONSTRAINT "products_description_length" CHECK ("products"."description" is null or char_length("products"."description") between 1 and 280),
	CONSTRAINT "products_base_price_positive" CHECK ("products"."base_price_cents" > 0 and "products"."base_price_cents" <= 99999999),
	CONSTRAINT "products_photo_object_key" CHECK ("products"."photo_object_key" is null or "products"."photo_object_key" ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$')
);
--> statement-breakpoint
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "stock_adjustments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"merchant_id" uuid NOT NULL,
	"branch_offer_id" uuid NOT NULL,
	"delta" integer NOT NULL,
	"quantity_after" integer NOT NULL,
	"reason" text NOT NULL,
	"user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stock_adjustments_delta_nonzero" CHECK ("stock_adjustments"."delta" <> 0),
	CONSTRAINT "stock_adjustments_quantity_after_nonnegative" CHECK ("stock_adjustments"."quantity_after" >= 0),
	CONSTRAINT "stock_adjustments_reason_length" CHECK (char_length(btrim("stock_adjustments"."reason")) between 2 and 140)
);
--> statement-breakpoint
ALTER TABLE "stock_adjustments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "branch_offers" ADD CONSTRAINT "branch_offers_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_offers" ADD CONSTRAINT "branch_offers_product_merchant_fkey" FOREIGN KEY ("product_id","merchant_id") REFERENCES "public"."products"("id","merchant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_offers" ADD CONSTRAINT "branch_offers_branch_merchant_fkey" FOREIGN KEY ("branch_id","merchant_id") REFERENCES "public"."branches"("id","merchant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_offer_merchant_fkey" FOREIGN KEY ("branch_offer_id","merchant_id") REFERENCES "public"."branch_offers"("id","merchant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "branch_offers_branch_id_idx" ON "branch_offers" USING btree ("branch_id");--> statement-breakpoint
CREATE INDEX "products_merchant_id_idx" ON "products" USING btree ("merchant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "products_merchant_name_active_key" ON "products" USING btree ("merchant_id",lower(btrim("name"))) WHERE "products"."archived_at" is null;--> statement-breakpoint
CREATE INDEX "stock_adjustments_offer_idx" ON "stock_adjustments" USING btree ("branch_offer_id","created_at");--> statement-breakpoint
-- El bucket es privado. Solo el servidor, con la clave secreta, lee y escribe.
-- anon y authenticated no tienen política: la ficha pasa por la ruta autenticada.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public.products FROM anon, authenticated;
    REVOKE ALL ON TABLE public.branch_offers FROM anon, authenticated;
    REVOKE ALL ON TABLE public.stock_adjustments FROM anon, authenticated;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    -- En el Supabase alojado este insert puede fallar por permisos. No debe
    -- deshacer las tablas del catálogo: sin ellas /caja no abre.
    BEGIN
      INSERT INTO storage.buckets (id, name, public)
      VALUES ('product-photos', 'product-photos', false)
      ON CONFLICT (id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'No se creó el bucket product-photos: %', SQLERRM;
    END;
  END IF;
END $$;