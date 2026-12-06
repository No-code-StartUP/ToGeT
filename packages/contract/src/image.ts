import { z } from "zod";

/** 올릴 수 있는 사진: 10MB 이하 JPG·PNG·WEBP·GIF. 채팅 사진과 모임 인증샷이 함께 씁니다. */
export const MAX_CHAT_IMAGE_BYTES = 10 * 1024 * 1024;
export const imageFileSchema = z
	.file()
	.max(MAX_CHAT_IMAGE_BYTES, "10MB 이하 사진만 보낼 수 있어요")
	.mime(
		["image/jpeg", "image/png", "image/webp", "image/gif"],
		"사진(JPG, PNG, WEBP, GIF)만 보낼 수 있어요",
	);
