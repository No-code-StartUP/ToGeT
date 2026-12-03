ALTER TABLE "facilities" DROP CONSTRAINT "facilities_category_check";--> statement-breakpoint
ALTER TABLE "parties" DROP CONSTRAINT "parties_category_check";--> statement-breakpoint
ALTER TABLE "facilities" ADD CONSTRAINT "facilities_category_check" CHECK ("facilities"."category" in ('sports', 'study', 'gathering', 'stage', 'practice', 'craft', 'outdoor'));--> statement-breakpoint
ALTER TABLE "parties" ADD CONSTRAINT "parties_category_check" CHECK ("parties"."category" in ('sports', 'study', 'gathering', 'stage', 'practice', 'craft', 'outdoor'));