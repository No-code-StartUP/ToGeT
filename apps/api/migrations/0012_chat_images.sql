ALTER TABLE "chat_messages" ALTER COLUMN "body" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "image_path" text;