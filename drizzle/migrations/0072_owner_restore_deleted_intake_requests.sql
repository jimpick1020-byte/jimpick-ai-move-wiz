CREATE OR REPLACE FUNCTION public.list_owner_deleted_intake_requests(p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH page AS (
 SELECT r.id,r.customer_name,r.customer_phone,coalesce(r.submission->>'moveDate','') move_date,r.deleted_at
 FROM public.intake_requests r
 WHERE r.company_id=auth.uid() AND r.deleted_at IS NOT NULL AND r.status='cancelled' AND r.estimate_completed_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM public.estimate_purges p WHERE p.user_id=r.company_id AND p.estimate_id IN (r.estimate_id,r.source_estimate_id))
 ORDER BY r.deleted_at DESC,r.id LIMIT 51 OFFSET greatest(0,least(coalesce(p_offset,0),100000))
)
SELECT jsonb_build_object('ok',auth.uid() IS NOT NULL,'rows',coalesce(jsonb_agg(to_jsonb(page) ORDER BY deleted_at DESC,id),'[]'::jsonb)) FROM page;
$$;
REVOKE ALL ON FUNCTION public.list_owner_deleted_intake_requests(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_owner_deleted_intake_requests(integer) TO authenticated;
CREATE OR REPLACE FUNCTION public.restore_owner_deleted_intake_request(p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.intake_requests%ROWTYPE; owner_id uuid:=auth.uid();
BEGIN
 IF owner_id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','no_auth'); END IF;
 SELECT * INTO r FROM public.intake_requests WHERE id=p_request_id AND company_id=owner_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 IF r.estimate_completed_at IS NOT NULL OR EXISTS(SELECT 1 FROM public.estimate_purges p WHERE p.user_id=owner_id AND p.estimate_id IN (r.estimate_id,r.source_estimate_id)) THEN RETURN jsonb_build_object('ok',false,'reason','completed_or_purged'); END IF;
 IF r.deleted_at IS NULL THEN RETURN jsonb_build_object('ok',true,'already',true); END IF;
 IF r.status IS DISTINCT FROM 'cancelled' THEN RETURN jsonb_build_object('ok',false,'reason','not_manual'); END IF;
 UPDATE public.intake_requests SET deleted_at=NULL WHERE id=r.id AND company_id=owner_id;
 RETURN jsonb_build_object('ok',true);
END;
$$;
REVOKE ALL ON FUNCTION public.restore_owner_deleted_intake_request(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.restore_owner_deleted_intake_request(uuid) TO authenticated;