import { createClient } from "@supabase/supabase-js";

/** 채팅 사진과 모임 인증샷(`parties/…`)을 두는 비공개 버킷. `bun run db:setup-storage`가 만듭니다. */
export const CHAT_IMAGE_BUCKET = "chat-images";
/** 서명된 주소가 열려 있는 시간. 화면이 같은 사진을 다시 받지 않도록 넉넉히 하루. */
const SIGNED_URL_SECONDS = 60 * 60 * 24;

const IMAGE_EXTENSIONS: Record<string, string> = {
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
	"image/gif": "gif",
};

/** 사진 MIME 타입 → 파일 확장자(모르면 jpg). */
export function imageExtension(contentType: string) {
	return IMAGE_EXTENSIONS[contentType] ?? "jpg";
}

/**
 * 앱이 파일 저장소에 바라는 것. 운영은 Supabase Storage(`supabaseImageStorage`),
 * 테스트는 가짜(`test/client.ts`)를 넣습니다.
 */
export type ImageStorage = {
	upload: (path: string, file: Blob, contentType: string) => Promise<void>;
	/** 경로 → 서명된 주소. 만들지 못한 경로는 빠집니다. */
	signedUrls: (paths: string[]) => Promise<Map<string, string>>;
};

export function supabaseImageStorage(url: string, secretKey: string): ImageStorage {
	const bucket = () =>
		createClient(url, secretKey, {
			auth: { persistSession: false, autoRefreshToken: false },
		}).storage.from(CHAT_IMAGE_BUCKET);
	return {
		async upload(path, file, contentType) {
			const { error } = await bucket().upload(path, file, { contentType, upsert: false });
			if (error) throw new Error(`Storage upload failed: ${error.message}`);
		},
		async signedUrls(paths) {
			if (paths.length === 0) return new Map();
			const { data, error } = await bucket().createSignedUrls(paths, SIGNED_URL_SECONDS);
			if (error) throw new Error(`Storage signing failed: ${error.message}`);
			return new Map(
				data.flatMap((item) => (item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [])),
			);
		},
	};
}
