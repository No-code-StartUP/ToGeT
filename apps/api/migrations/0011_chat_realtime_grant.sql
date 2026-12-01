-- 새 Supabase 프로젝트는 public 테이블에 authenticated 읽기 권한을 기본으로 주지 않습니다.
-- Realtime이 받는 사람 권한으로 RLS를 확인하려면 chat_messages 읽기 권한이 있어야 합니다.
-- 실제로 무엇을 읽을 수 있는지는 0010의 정책(방에 속한 두 사람만)이 정합니다.
-- 다른 테이블은 여전히 권한도 정책도 없어서 브라우저 키로 직접 읽을 수 없습니다.
GRANT SELECT ON public.chat_messages TO authenticated;
