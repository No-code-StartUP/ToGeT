-- 별점 전에 남긴 후기는 5점으로 채운 뒤 기본값을 없앱니다(새 후기는 별점을 꼭 받음).
ALTER TABLE "reviews" ADD COLUMN "rating" integer NOT NULL DEFAULT 5;--> statement-breakpoint
ALTER TABLE "reviews" ALTER COLUMN "rating" DROP DEFAULT;--> statement-breakpoint
CREATE INDEX "chat_messages_room_id_idx" ON "chat_messages" USING btree ("room_id","sent_at");--> statement-breakpoint
CREATE INDEX "chat_rooms_guest_id_idx" ON "chat_rooms" USING btree ("guest_id");--> statement-breakpoint
CREATE INDEX "facilities_category_sport_idx" ON "facilities" USING btree ("category","sport");--> statement-breakpoint
CREATE INDEX "facilities_region_idx" ON "facilities" USING btree ("sido","sigungu","dong");--> statement-breakpoint
CREATE INDEX "parties_created_at_idx" ON "parties" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "parties_host_id_idx" ON "parties" USING btree ("host_id");--> statement-breakpoint
CREATE INDEX "parties_facility_id_idx" ON "parties" USING btree ("facility_id");--> statement-breakpoint
CREATE INDEX "party_members_user_id_idx" ON "party_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "post_comments_post_id_idx" ON "post_comments" USING btree ("post_id","created_at");--> statement-breakpoint
CREATE INDEX "posts_created_at_idx" ON "posts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "reviews_user_id_idx" ON "reviews" USING btree ("user_id","facility_id");--> statement-breakpoint
CREATE INDEX "reviews_facility_id_idx" ON "reviews" USING btree ("facility_id");--> statement-breakpoint
ALTER TABLE "facilities" ADD CONSTRAINT "facilities_category_check" CHECK ("facilities"."category" in ('sports', 'study', 'gathering', 'stage', 'craft', 'outdoor'));--> statement-breakpoint
ALTER TABLE "facilities" ADD CONSTRAINT "facilities_sport_check" CHECK ("facilities"."sport" in ('badminton', 'soccer', 'tennis', 'table_tennis', 'basketball', 'baseball', 'jokgu', 'volleyball', 'golf', 'swimming', 'indoor', 'other'));--> statement-breakpoint
ALTER TABLE "parties" ADD CONSTRAINT "parties_category_check" CHECK ("parties"."category" in ('sports', 'study', 'gathering', 'stage', 'craft', 'outdoor'));--> statement-breakpoint
ALTER TABLE "parties" ADD CONSTRAINT "parties_time_check" CHECK ("parties"."ends_at" > "parties"."starts_at");--> statement-breakpoint
ALTER TABLE "parties" ADD CONSTRAINT "parties_capacity_check" CHECK ("parties"."capacity" between 2 and 20);--> statement-breakpoint
ALTER TABLE "parties" ADD CONSTRAINT "parties_member_count_check" CHECK ("parties"."member_count" between 1 and "parties"."capacity");--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_category_check" CHECK ("posts"."category" in ('chat', 'tip', 'question', 'review'));--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_counts_check" CHECK ("posts"."like_count" >= 0 and "posts"."comment_count" >= 0);--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_check" CHECK ("reviews"."rating" between 1 and 5);--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_companion_count_check" CHECK ("visits"."companion_count" >= 0);