ALTER TABLE "pages" ADD COLUMN "locked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "pages" ADD COLUMN "locked_by" text;--> statement-breakpoint
ALTER TABLE "pages" ADD CONSTRAINT "pages_locked_by_user_id_fk" FOREIGN KEY ("locked_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;