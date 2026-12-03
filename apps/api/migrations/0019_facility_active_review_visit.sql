ALTER TABLE "facilities" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
-- 후기를 방문 한 번에 묶습니다. 이미 있는 후기는 같은 사람·같은 시설의 방문과 오래된 것부터
-- 짝지어 채우고, 짝이 없는 후기(다녀온 기록이 없는데 남은 것)는 지웁니다.
ALTER TABLE "reviews" ADD COLUMN "visit_id" text;--> statement-breakpoint
WITH r AS (
	SELECT id, user_id, facility_id,
		row_number() OVER (PARTITION BY user_id, facility_id ORDER BY created_at, id) AS n
	FROM "reviews"
), v AS (
	SELECT id, user_id, facility_id,
		row_number() OVER (PARTITION BY user_id, facility_id ORDER BY visited_on, id) AS n
	FROM "visits"
)
UPDATE "reviews" SET "visit_id" = v.id
FROM r JOIN v ON v.user_id = r.user_id AND v.facility_id = r.facility_id AND v.n = r.n
WHERE "reviews".id = r.id;--> statement-breakpoint
DELETE FROM "reviews" WHERE "visit_id" IS NULL;--> statement-breakpoint
ALTER TABLE "reviews" ALTER COLUMN "visit_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_id_user_facility_unique" UNIQUE("id","user_id","facility_id");--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_visit_id_unique" UNIQUE("visit_id");--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_visit_fk" FOREIGN KEY ("visit_id","user_id","facility_id") REFERENCES "public"."visits"("id","user_id","facility_id") ON DELETE cascade ON UPDATE no action;
