CREATE OR REPLACE FUNCTION public.list_owner_deleted_estimates(p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
WITH deleted AS (
 SELECT estimate_id, deleted_at FROM estimate_terms WHERE user_id=auth.uid() AND deleted_at IS NOT NULL AND deletion_source IN ('calendar','history','admin')
 UNION ALL
 SELECT estimate_id, deleted_at FROM estimate_drafts WHERE user_id=auth.uid() AND deleted_at IS NOT NULL AND deletion_source IN ('calendar','history','admin') AND deletion_reason IS DISTINCT FROM 'unconverted_intake_draft'
), grouped AS (
 SELECT estimate_id,max(deleted_at) deleted_at FROM deleted d WHERE NOT EXISTS (SELECT 1 FROM estimate_purges p WHERE p.user_id=auth.uid() AND p.estimate_id=d.estimate_id) GROUP BY estimate_id
), page AS (SELECT * FROM grouped ORDER BY deleted_at DESC,estimate_id LIMIT 51 OFFSET greatest(0,least(coalesce(p_offset,0),100000))), rows AS (
 SELECT g.*,coalesce(t.customer_name,d.payload->>'customerName','') customer_name,coalesce(t.move_date,d.payload->>'moveDate','') move_date,coalesce(t.sheet_no,'') sheet_no
 FROM page g
 LEFT JOIN LATERAL (SELECT customer_name,move_date,sheet_no FROM estimate_terms WHERE user_id=auth.uid() AND estimate_id=g.estimate_id ORDER BY sheet_version DESC LIMIT 1) t ON true
 LEFT JOIN LATERAL (SELECT payload FROM estimate_drafts WHERE user_id=auth.uid() AND estimate_id=g.estimate_id LIMIT 1) d ON true
)
SELECT jsonb_build_object('ok',auth.uid() IS NOT NULL,'rows',coalesce(jsonb_agg(to_jsonb(rows) ORDER BY deleted_at DESC,estimate_id),'[]'::jsonb)) FROM rows;
$$;
REVOKE ALL ON FUNCTION public.list_owner_deleted_estimates(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_owner_deleted_estimates(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.restore_owner_deleted_estimate(p_estimate_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner_id uuid:=auth.uid(); n integer; m integer;
BEGIN
 IF owner_id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','no_auth'); END IF;
 IF p_estimate_id IS NULL OR length(p_estimate_id)=0 OR length(p_estimate_id)>120 THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(owner_id::text||':'||p_estimate_id,0));
 PERFORM 1 FROM estimate_terms WHERE user_id=owner_id AND estimate_id=p_estimate_id FOR UPDATE;
 PERFORM 1 FROM estimate_drafts WHERE user_id=owner_id AND estimate_id=p_estimate_id FOR UPDATE;
 IF EXISTS (SELECT 1 FROM estimate_purges WHERE user_id=owner_id AND estimate_id=p_estimate_id) THEN RETURN jsonb_build_object('ok',false,'reason','purged'); END IF;
 IF NOT EXISTS (SELECT 1 FROM estimate_terms WHERE user_id=owner_id AND estimate_id=p_estimate_id AND deleted_at IS NOT NULL AND deletion_source IN ('calendar','history','admin')) AND NOT EXISTS (SELECT 1 FROM estimate_drafts WHERE user_id=owner_id AND estimate_id=p_estimate_id AND deleted_at IS NOT NULL AND deletion_source IN ('calendar','history','admin') AND deletion_reason IS DISTINCT FROM 'unconverted_intake_draft') THEN
  IF EXISTS (SELECT 1 FROM estimate_terms WHERE user_id=owner_id AND estimate_id=p_estimate_id AND deleted_at IS NULL) OR EXISTS (SELECT 1 FROM estimate_drafts WHERE user_id=owner_id AND estimate_id=p_estimate_id AND deleted_at IS NULL) THEN RETURN jsonb_build_object('ok',true,'already',true); END IF;
  RETURN jsonb_build_object('ok',false,'reason','not_found');
 END IF;
 UPDATE estimate_terms SET deleted_at=NULL,deleted_by=NULL,deletion_source=NULL,deletion_reason=NULL,archive_restored_at=now(),updated_at=now() WHERE user_id=owner_id AND estimate_id=p_estimate_id AND deleted_at IS NOT NULL AND deletion_source IN ('calendar','history','admin'); GET DIAGNOSTICS n=ROW_COUNT;
 UPDATE estimate_drafts SET deleted_at=NULL,deleted_by=NULL,deletion_source=NULL,deletion_reason=NULL,archive_restored_at=now(),updated_at=now() WHERE user_id=owner_id AND estimate_id=p_estimate_id AND deleted_at IS NOT NULL AND deletion_source IN ('calendar','history','admin') AND deletion_reason IS DISTINCT FROM 'unconverted_intake_draft'; GET DIAGNOSTICS m=ROW_COUNT;
 RETURN jsonb_build_object('ok',n+m>0);
END;
$$;
REVOKE ALL ON FUNCTION public.restore_owner_deleted_estimate(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.restore_owner_deleted_estimate(text) TO authenticated;