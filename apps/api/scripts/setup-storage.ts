// 채팅 사진용 비공개 버킷을 만들거나 설정을 맞춥니다: `bun run db:setup-storage`.
// 여러 번 돌려도 됩니다. 사진은 API만 올리고, 보여줄 때는 서명된 주소를 씁니다.
import { MAX_CHAT_IMAGE_BYTES } from "@app/contract";
import { createClient } from "@supabase/supabase-js";
import { CHAT_IMAGE_BUCKET } from "../src/storage";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("SUPABASE_URL, SUPABASE_SECRET_KEY가 .dev.vars에 없어요");

const { storage } = createClient(url, key, { auth: { persistSession: false } });
const options = {
	public: false,
	fileSizeLimit: MAX_CHAT_IMAGE_BYTES,
	allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
};
const { data: existing } = await storage.getBucket(CHAT_IMAGE_BUCKET);
const { error } = existing
	? await storage.updateBucket(CHAT_IMAGE_BUCKET, options)
	: await storage.createBucket(CHAT_IMAGE_BUCKET, options);
if (error) throw error;
console.log(
	`${CHAT_IMAGE_BUCKET} 버킷${existing ? " 설정을 맞췄어요" : "을 만들었어요"} (비공개, 10MB, 사진만)`,
);
