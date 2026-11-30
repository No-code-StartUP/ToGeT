-- 가입(auth.users 생성)할 때 public.profiles를 함께 만듭니다.
-- 닉네임은 회원가입 폼이 signUp의 options.data.nickname으로 넘깁니다.
-- 없으면 "이웃" + id 앞 4자리로 채웁니다.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
	INSERT INTO public.profiles (id, nickname)
	VALUES (
		NEW.id,
		COALESCE(
			NULLIF(btrim(NEW.raw_user_meta_data ->> 'nickname'), ''),
			'이웃' || substr(NEW.id::text, 1, 4)
		)
	);
	RETURN NEW;
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
--> statement-breakpoint
CREATE TRIGGER on_auth_user_created
	AFTER INSERT ON auth.users
	FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
