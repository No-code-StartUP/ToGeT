import { useState } from "react";
import { cn } from "@/shared/lib/cn";

type PhotoThumbProps = { src: string | null | undefined; alt: string; className?: string };

/** 장소 사진 칸. 사진이 없거나 못 불러오면 빈 회색 칸으로 둡니다. */
export function PhotoThumb({ src, alt, className }: PhotoThumbProps) {
	const [broken, setBroken] = useState(false);
	const box = cn("size-[52px] shrink-0 overflow-hidden rounded-xl bg-muted", className);
	if (!src || broken) return <div className={box} aria-hidden />;
	return (
		<img
			src={src}
			alt={alt}
			loading="lazy"
			referrerPolicy="no-referrer"
			onError={() => setBroken(true)}
			className={cn(box, "object-cover")}
		/>
	);
}
