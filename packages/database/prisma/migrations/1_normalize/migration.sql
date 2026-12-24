-- Moves lists that were stored inside one column into tables of their own, and lets the database refuse impossible values.
-- The old columns stay, so the previous version of the API keeps working while this one starts.
-- Prisma sends this file as one transaction: either all of it is applied or nothing.

SET lock_timeout = '30s';

-- Finds a word anywhere in a text without reading the whole table
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- DropIndex
DROP INDEX "products_status_idx";

-- DropIndex
DROP INDEX "orders_status_idx";

-- DropIndex
DROP INDEX "orders_customerEmail_idx";

-- DropIndex
DROP INDEX "orders_customerId_idx";

-- DropIndex
DROP INDEX "orders_paymentMethod_idx";

-- DropIndex
DROP INDEX "orders_paymentStatus_idx";

-- DropIndex
DROP INDEX "orders_paymentMethod_paymentStatus_idx";

-- DropIndex
DROP INDEX "wishlist_items_customerId_idx";

-- DropIndex
DROP INDEX "expenses_category_idx";

-- DropIndex
DROP INDEX "notifications_type_idx";

-- DropIndex
DROP INDEX "notifications_read_idx";

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "garmentTable" JSONB,
ADD COLUMN     "madeToMeasure" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "searchText" TEXT NOT NULL DEFAULT '',
ALTER COLUMN "price" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "compareAtPrice" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "promoCode" TEXT,
ADD COLUMN     "promotionId" TEXT,
ALTER COLUMN "subtotal" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "shippingCost" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "discount" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "total" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "advanceDue" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "order_items" ALTER COLUMN "price" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "payment_method_configs" ADD COLUMN     "accountName" TEXT,
ADD COLUMN     "accountNumber" TEXT;

-- AlterTable
ALTER TABLE "shipping_methods" ALTER COLUMN "price" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "freeAbove" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "promotions" ALTER COLUMN "value" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "minOrder" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "carts" ALTER COLUMN "items" SET DEFAULT '[]';

-- AlterTable
ALTER TABLE "expenses" ADD COLUMN     "externalId" TEXT,
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "finance_reports" ALTER COLUMN "totalRevenue" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "totalExpense" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "adSpend" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "profit" SET DATA TYPE DECIMAL(12,2);

-- CreateTable
CREATE TABLE "product_details" (
    "productId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "product_details_pkey" PRIMARY KEY ("productId","name")
);

-- CreateTable
CREATE TABLE "product_matches" (
    "productId" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "product_matches_pkey" PRIMARY KEY ("productId","matchId")
);

-- CreateTable
CREATE TABLE "cart_items" (
    "id" TEXT NOT NULL,
    "cartId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "variantId" TEXT,
    "size" TEXT,
    "color" TEXT,
    "customSize" TEXT,
    "quantity" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_addresses" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "province" TEXT NOT NULL,
    "postalCode" TEXT,
    "phone" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "customer_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limit_hits" (
    "key" TEXT NOT NULL,
    "hits" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limit_hits_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "product_details_name_value_idx" ON "product_details"("name", "value");

-- CreateIndex
CREATE INDEX "product_matches_matchId_idx" ON "product_matches"("matchId");

-- CreateIndex
CREATE INDEX "cart_items_cartId_idx" ON "cart_items"("cartId");

-- CreateIndex
CREATE INDEX "cart_items_productId_idx" ON "cart_items"("productId");

-- CreateIndex
CREATE INDEX "cart_items_variantId_idx" ON "cart_items"("variantId");

-- CreateIndex
CREATE INDEX "customer_addresses_customerId_idx" ON "customer_addresses"("customerId");

-- CreateIndex
CREATE INDEX "jobs_failedAt_runAt_idx" ON "jobs"("failedAt", "runAt");

-- CreateIndex
CREATE INDEX "rate_limit_hits_resetAt_idx" ON "rate_limit_hits"("resetAt");

-- CreateIndex
CREATE INDEX "navigation_items_parentId_idx" ON "navigation_items"("parentId");

-- CreateIndex
CREATE INDEX "categories_parentId_idx" ON "categories"("parentId");

-- CreateIndex
CREATE INDEX "collection_products_productId_idx" ON "collection_products"("productId");

-- CreateIndex
CREATE INDEX "products_status_price_idx" ON "products"("status", "price");

-- CreateIndex
CREATE INDEX "products_searchText_idx" ON "products" USING GIN ("searchText" gin_trgm_ops);

-- CreateIndex
CREATE UNIQUE INDEX "orders_idempotencyKey_key" ON "orders"("idempotencyKey");

-- CreateIndex
CREATE INDEX "orders_status_createdAt_idx" ON "orders"("status", "createdAt");

-- CreateIndex
CREATE INDEX "orders_customerId_createdAt_idx" ON "orders"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "orders_paymentStatus_paymentMethod_createdAt_idx" ON "orders"("paymentStatus", "paymentMethod", "createdAt");

-- CreateIndex
CREATE INDEX "orders_promotionId_idx" ON "orders"("promotionId");

-- CreateIndex
CREATE INDEX "orders_search_idx" ON "orders" USING GIN ("orderNumber" gin_trgm_ops, "customerName" gin_trgm_ops, "customerEmail" gin_trgm_ops, "customerPhone" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "order_items_variantId_idx" ON "order_items"("variantId");

-- CreateIndex
CREATE INDEX "customers_search_idx" ON "customers" USING GIN ("name" gin_trgm_ops, "email" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "wishlist_items_productId_idx" ON "wishlist_items"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "expenses_externalId_key" ON "expenses"("externalId");

-- CreateIndex
CREATE INDEX "notifications_type_createdAt_idx" ON "notifications"("type", "createdAt");

-- ─── Existing data ───────────────────────────────────────────

-- Codes and email addresses are compared exactly from now on, so they are stored in one form.
UPDATE "promotions" p SET "code" = upper(trim("code"))
WHERE "code" <> upper(trim("code")) AND NOT EXISTS (SELECT 1 FROM "promotions" o WHERE o."id" <> p."id" AND upper(trim(o."code")) = upper(trim(p."code")));
UPDATE "customers" c SET "email" = lower(trim("email"))
WHERE "email" <> lower(trim("email")) AND NOT EXISTS (SELECT 1 FROM "customers" o WHERE o."id" <> c."id" AND lower(trim(o."email")) = lower(trim(c."email")));
UPDATE "admin_users" a SET "email" = lower(trim("email"))
WHERE "email" <> lower(trim("email")) AND NOT EXISTS (SELECT 1 FROM "admin_users" o WHERE o."id" <> a."id" AND lower(trim(o."email")) = lower(trim(a."email")));
UPDATE "orders" SET "customerEmail" = lower(trim("customerEmail")) WHERE "customerEmail" <> lower(trim("customerEmail"));

-- Facts such as "Fabric: Cotton" were written below the description, after a line with "---".
CREATE TEMPORARY TABLE "old_parts" AS
SELECT "id" AS "productId", regexp_split_to_array(replace("description", E'\r', ''), '\n\s*-{3,}\s*(\n|$)|^-{3,}\s*\n') AS "parts"
FROM "products" WHERE "description" ~ '(^|\n)\s*-{3,}\s*(\n|$)';

CREATE TEMPORARY TABLE "old_lines" AS
SELECT p."productId", l."line", l."position", f."name", trim(substr(l."line", strpos(l."line", ':') + 1)) AS "value"
FROM "old_parts" p
CROSS JOIN LATERAL regexp_split_to_table(array_to_string(p."parts"[2:], E'\n'), '\n') WITH ORDINALITY AS l("line", "position")
LEFT JOIN unnest(ARRAY['Fabric','Fit','Sleeve','Season','Occasion','Care','Model','Dispatch','Garment','Goes with','Made to measure']) AS f("name")
  ON lower(f."name") = lower(trim(split_part(l."line", ':', 1))) AND strpos(l."line", ':') > 1;

CREATE TEMPORARY TABLE "old_facts" AS
SELECT DISTINCT ON ("productId", "name") "productId", "name", "value"
FROM "old_lines" WHERE "name" IS NOT NULL AND "value" <> '' ORDER BY "productId", "name", "position" DESC;

INSERT INTO "product_details" ("productId", "name", "value")
SELECT "productId", "name", "value" FROM "old_facts" WHERE "name" NOT IN ('Garment', 'Goes with', 'Made to measure');

INSERT INTO "product_matches" ("productId", "matchId", "order")
SELECT f."productId", m."id", min(s."position")::int - 1
FROM "old_facts" f
CROSS JOIN LATERAL unnest(string_to_array(f."value", ',')) WITH ORDINALITY AS s("slug", "position")
JOIN "products" m ON m."slug" = trim(s."slug") AND m."id" <> f."productId"
WHERE f."name" = 'Goes with' GROUP BY f."productId", m."id";

UPDATE "products" p SET "madeToMeasure" = true FROM "old_facts" f WHERE f."productId" = p."id" AND f."name" = 'Made to measure' AND f."value" ~* '^(yes|true)$';

UPDATE "products" p SET "garmentTable" = t."rows"
FROM (
  SELECT f."productId", jsonb_agg((SELECT jsonb_agg(trim(c."cell") ORDER BY c."position") FROM unnest(string_to_array(r."row", ',')) WITH ORDINALITY AS c("cell", "position")) ORDER BY r."position") AS "rows"
  FROM "old_facts" f CROSS JOIN LATERAL unnest(string_to_array(f."value", '/')) WITH ORDINALITY AS r("row", "position")
  WHERE f."name" = 'Garment' AND trim(r."row") <> '' GROUP BY f."productId"
) t WHERE t."productId" = p."id";

-- Lines that are not a known fact stay in the description, so nothing that was written gets lost.
UPDATE "products" p SET "description" = NULLIF(concat_ws(E'\n\n', NULLIF(trim(o."parts"[1], E' \n\t'), ''), l."rest"), '')
FROM "old_parts" o
LEFT JOIN (SELECT "productId", string_agg(trim("line"), E'\n' ORDER BY "position") AS "rest" FROM "old_lines" WHERE "name" IS NULL AND trim("line") <> '' GROUP BY "productId") l ON l."productId" = o."productId"
WHERE o."productId" = p."id" AND EXISTS (SELECT 1 FROM "old_facts" f WHERE f."productId" = p."id");

UPDATE "products" p SET "searchText" = concat_ws(' ', p."name", p."description", (SELECT string_agg(d."value", ' ' ORDER BY d."name") FROM "product_details" d WHERE d."productId" = p."id"));

DROP TABLE "old_facts", "old_lines", "old_parts";

INSERT INTO "customer_addresses" ("id", "customerId", "fullName", "address", "city", "province", "postalCode", "phone", "order")
SELECT gen_random_uuid()::text, c."id", COALESCE(a."item"->>'fullName', c."name"), a."item"->>'address', COALESCE(a."item"->>'city', ''), COALESCE(a."item"->>'province', ''),
       NULLIF(a."item"->>'postalCode', ''), COALESCE(a."item"->>'phone', c."phone", ''), a."position"::int - 1
FROM "customers" c
CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(c."addresses") = 'array' THEN c."addresses" ELSE '[]'::jsonb END) WITH ORDINALITY AS a("item", "position")
WHERE jsonb_typeof(a."item") = 'object' AND COALESCE(a."item"->>'address', '') <> '';

INSERT INTO "cart_items" ("id", "cartId", "productId", "variantId", "size", "color", "customSize", "quantity", "order")
SELECT gen_random_uuid()::text, c."id", p."id", v."id", i."item"->>'size', i."item"->>'color', i."item"->>'customSize',
       CASE WHEN i."item"->>'quantity' ~ '^[0-9]{1,3}$' THEN LEAST(GREATEST((i."item"->>'quantity')::int, 1), 20) ELSE 1 END, i."position"::int - 1
FROM "carts" c
CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(c."items") = 'array' THEN c."items" ELSE '[]'::jsonb END) WITH ORDINALITY AS i("item", "position")
JOIN "products" p ON p."id" = i."item"->>'productId'
LEFT JOIN "product_variants" v ON v."id" = i."item"->>'variantId' AND v."productId" = p."id";

DO $$
DECLARE row record; account jsonb;
BEGIN
  FOR row IN SELECT "id", "config" FROM "payment_method_configs" LOOP
    BEGIN
      account := row."config"::jsonb;
      UPDATE "payment_method_configs" SET "accountNumber" = NULLIF(account->>'accountNumber', ''), "accountName" = NULLIF(account->>'accountName', '') WHERE "id" = row."id";
    EXCEPTION WHEN invalid_text_representation THEN NULL; -- not readable before either
    END;
  END LOOP;
END $$;

-- A size that was deleted since can no longer be linked to
UPDATE "order_items" i SET "variantId" = NULL WHERE "variantId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "product_variants" v WHERE v."id" = i."variantId");

-- ─── Rules ───────────────────────────────────────────────────
-- NOT VALID: old rows are left alone, every new or changed row must follow the rule.

ALTER TABLE "products" ADD CONSTRAINT "products_price_check" CHECK ("price" >= 0 AND ("compareAtPrice" IS NULL OR "compareAtPrice" >= 0)) NOT VALID,
  ADD CONSTRAINT "products_status_check" CHECK ("status" IN ('draft', 'published', 'archived')) NOT VALID;
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_stock_check" CHECK ("stock" >= 0) NOT VALID;
ALTER TABLE "orders" ADD CONSTRAINT "orders_amounts_check" CHECK ("subtotal" >= 0 AND "shippingCost" >= 0 AND "discount" >= 0 AND "total" >= 0) NOT VALID,
  ADD CONSTRAINT "orders_status_check" CHECK ("status" IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'needs_verification')) NOT VALID,
  ADD CONSTRAINT "orders_paymentStatus_check" CHECK ("paymentStatus" IN ('pending', 'paid', 'refunded')) NOT VALID;
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_check" CHECK ("quantity" > 0 AND "price" >= 0) NOT VALID;
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_quantity_check" CHECK ("quantity" BETWEEN 1 AND 20);
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_check" CHECK ("type" IN ('percentage', 'fixed') AND "value" > 0 AND ("type" <> 'percentage' OR "value" <= 100) AND "usedCount" >= 0) NOT VALID;
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_amount_check" CHECK ("amount" > 0) NOT VALID;
ALTER TABLE "shipping_methods" ADD CONSTRAINT "shipping_methods_price_check" CHECK ("price" >= 0) NOT VALID;
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_role_check" CHECK ("role" IN ('super_admin', 'admin', 'editor', 'viewer')) NOT VALID;

-- AddForeignKey
ALTER TABLE "product_details" ADD CONSTRAINT "product_details_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_matches" ADD CONSTRAINT "product_matches_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_matches" ADD CONSTRAINT "product_matches_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "promotions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

