CREATE TABLE "product_creation_requests" (
	"merchant_id" uuid NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"payload_hash" text NOT NULL,
	"product_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_creation_requests_merchant_key" UNIQUE("merchant_id","idempotency_key"),
	CONSTRAINT "product_creation_requests_hash_format" CHECK ("product_creation_requests"."payload_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "product_creation_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "product_creation_requests" ADD CONSTRAINT "product_creation_requests_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_creation_requests" ADD CONSTRAINT "product_creation_requests_product_merchant_fkey" FOREIGN KEY ("product_id","merchant_id") REFERENCES "public"."products"("id","merchant_id") ON DELETE restrict ON UPDATE no action;