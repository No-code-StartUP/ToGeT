import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/shared/lib";

const buttonVariants = cva(
	"inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
	{
		variants: {
			variant: {
				primary: "bg-primary text-primary-foreground hover:bg-primary/90",
				outline: "border border-input bg-transparent hover:bg-accent hover:text-accent-foreground",
				ghost: "hover:bg-accent hover:text-accent-foreground",
				/** 화면의 주요 행동(한 화면에 하나). DESIGN.md 7장 버튼. */
				brand: "bg-brand text-brand-foreground transition-opacity disabled:opacity-60",
				/** 카드 위 흰 보조 버튼. */
				secondary: "bg-card text-foreground hover:bg-card/70",
			},
			size: {
				sm: "h-8 px-3",
				md: "h-10 px-4",
				"icon-sm": "size-8",
				"icon-md": "size-10",
				/** 하단 주요 버튼: 51px, 16 bold. */
				cta: "h-[51px] w-full rounded-xl text-base leading-[23px] font-bold",
				/** 보조 버튼: 41px, 13 medium. */
				secondary: "h-[41px] rounded-lg text-[13px] leading-[19px] font-medium",
			},
		},
		defaultVariants: {
			variant: "primary",
			size: "md",
		},
	},
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
	return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
