CREATE TABLE "colors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"hex" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "colors_name_check" CHECK ("colors"."name" = btrim("colors"."name") and "colors"."name" <> ''),
	CONSTRAINT "colors_hex_check" CHECK ("colors"."hex" ~ '^#[0-9a-f]{6}$')
);
--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT "products_color_name_check";--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT "products_family_color_check";--> statement-breakpoint
DROP INDEX "products_family_color_unique";--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "color_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "secondary_color_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "colors_name_unique" ON "colors" USING btree (lower("name"));--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_color_id_colors_id_fk" FOREIGN KEY ("color_id") REFERENCES "public"."colors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_secondary_color_id_colors_id_fk" FOREIGN KEY ("secondary_color_id") REFERENCES "public"."colors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "products_color_idx" ON "products" USING btree ("color_id");--> statement-breakpoint
CREATE INDEX "products_secondary_color_idx" ON "products" USING btree ("secondary_color_id") WHERE "products"."secondary_color_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "products_family_color_unique" ON "products" USING btree ("family_id","color_id",coalesce("secondary_color_id", '00000000-0000-0000-0000-000000000000')) WHERE "products"."family_id" is not null;--> statement-breakpoint
INSERT INTO "colors" ("name", "hex") VALUES ('Preto', '#111014'), ('Branco', '#ffffff'), ('Off-white', '#f3f0ea'), ('Cinza mescla', '#c6c1d1'), ('Verde', '#0f6b37');--> statement-breakpoint
UPDATE "products" SET "color_id" = "colors"."id" FROM "colors" WHERE lower("colors"."name") = lower("products"."color_name");--> statement-breakpoint
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "products" WHERE "color_name" IS NOT NULL AND "color_id" IS NULL) THEN RAISE EXCEPTION 'products.color_name has a value outside the color catalog: add it to the INSERT above'; END IF; END $$;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_secondary_color_check" CHECK ("products"."secondary_color_id" is null or ("products"."color_id" is not null and "products"."secondary_color_id" <> "products"."color_id"));--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_family_color_check" CHECK ("products"."family_id" is null or "products"."color_id" is not null);