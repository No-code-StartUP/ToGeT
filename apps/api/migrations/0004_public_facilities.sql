ALTER TABLE "facilities" ADD COLUMN "venue" text NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "type" text NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "categories" text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "sido" text NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "sigungu" text NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "dong" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "address" text NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "lat" double precision NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "lng" double precision NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "closed_days" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "weekday_hours" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "weekend_hours" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "is_paid" boolean NOT NULL;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "fee" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "capacity" integer;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "amenities" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "apply_method" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "homepage" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "manager" text;--> statement-breakpoint
ALTER TABLE "facilities" ADD COLUMN "data_date" date;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "place_name" text DEFAULT '고양시 덕양구 행신동' NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "place_lat" double precision DEFAULT 37.6304 NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "place_lng" double precision DEFAULT 126.8378 NOT NULL;