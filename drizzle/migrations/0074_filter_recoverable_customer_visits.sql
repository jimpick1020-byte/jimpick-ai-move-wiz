CREATE INDEX IF NOT EXISTS intake_requests_deleted_owner_order ON public.intake_requests(company_id,deleted_at DESC,id) WHERE deleted_at IS NOT NULL;
CREATE OR REPLACE FUNCTION public.list_owner_deleted_intake_requests(p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH page AS (
 SELECT r.id,r.customer_name,r.customer_phone,coalesce(r.submission->>'moveDate','') move_date,r.deleted_at
 FROM public.intake_requests r
 WHERE r.company_id=auth.uid() AND r.deleted_at IS NOT NULL AND r.status='cancelled' AND r.estimate_completed_at IS NULL AND r.visit_completed_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM public.estimate_purges p WHERE p.user_id=r.company_id AND p.estimate_id IN (r.estimate_id,r.source_estimate_id))
 AND NOT public.has_confirmed_calendar_deposit(r.company_id,r.estimate_id)
 AND (r.source_estimate_id IS NULL OR NOT public.has_confirmed_calendar_deposit(r.company_id,r.source_estimate_id))
 ORDER BY r.deleted_at DESC,r.id LIMIT 51 OFFSET greatest(0,least(coalesce(p_offset,0),100000))
)
SELECT jsonb_build_object('ok',auth.uid() IS NOT NULL,'rows',coalesce(jsonb_agg(to_jsonb(page) ORDER BY deleted_at DESC,id),'[]'::jsonb)) FROM page;
$$;
REVOKE ALL ON FUNCTION public.list_owner_deleted_intake_requests(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_owner_deleted_intake_requests(integer) TO authenticated;