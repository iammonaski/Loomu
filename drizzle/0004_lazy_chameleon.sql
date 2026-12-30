ALTER TABLE "pages" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "pages" ADD COLUMN "published_by" text;--> statement-breakpoint
ALTER TABLE "pages" ADD COLUMN "share_token" text;--> statement-breakpoint
ALTER TABLE "pages" ADD CONSTRAINT "pages_published_by_user_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pages" ADD CONSTRAINT "pages_share_token_unique" UNIQUE("share_token");