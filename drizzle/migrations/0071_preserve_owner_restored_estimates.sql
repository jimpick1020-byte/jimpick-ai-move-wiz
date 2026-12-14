DO $$ DECLARE definition text; patched text; BEGIN
 definition:=pg_get_functiondef('public.auto_archive_past_estimate_notices()'::regprocedure);
 patched:=replace(definition,'    -- 이미 자동 정리로 숨겨진 건도 같은 기준으로 확인합니다', '    -- 사용자가 명시적으로 복원한 기록은 재삭제하지 않습니다.
    IF EXISTS (SELECT 1 FROM estimate_terms WHERE user_id=c.user_id AND estimate_id=c.estimate_id AND archive_restored_at IS NOT NULL)
       OR EXISTS (SELECT 1 FROM estimate_drafts WHERE user_id=c.user_id AND estimate_id=c.estimate_id AND archive_restored_at IS NOT NULL) THEN CONTINUE; END IF;
    -- 이미 자동 정리로 숨겨진 건도 같은 기준으로 확인합니다');
 IF patched=definition THEN RAISE EXCEPTION 'cleanup_restore_guard_anchor_missing'; END IF;
 EXECUTE patched;
END $$;