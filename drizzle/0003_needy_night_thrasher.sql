ALTER TABLE "invitations" ADD COLUMN "created_at" timestamp NOT NULL;--> statement-breakpoint
ALTER TABLE "jwkss" ADD COLUMN "expires_at" timestamp NOT NULL;--> statement-breakpoint
ALTER TABLE "jwkss" ADD COLUMN "alg" text NOT NULL;--> statement-breakpoint
ALTER TABLE "jwkss" ADD COLUMN "crv" text NOT NULL;