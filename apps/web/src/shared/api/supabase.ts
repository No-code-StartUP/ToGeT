import { createClient } from "@supabase/supabase-js";
import { env } from "@/shared/config";

/**
 * 브라우저용 Supabase 클라이언트. 로그인·회원가입·비밀번호 재설정과 세션
 * 보관(localStorage)만 맡습니다. 앱 데이터는 `orpc`로 API를 거쳐 읽고 씁니다.
 */
export const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY);
