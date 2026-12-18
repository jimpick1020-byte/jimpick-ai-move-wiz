export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_cron_secrets: {
        Row: {
          created_at: string
          name: string
          secret: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          secret?: string
        }
        Update: {
          created_at?: string
          name?: string
          secret?: string
        }
        Relationships: []
      }
      bank_sms_ingest_tokens: {
        Row: {
          company_id: string
          created_at: string
          last_received_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          last_received_at?: string | null
          token_hash: string
        }
        Update: {
          company_id?: string
          created_at?: string
          last_received_at?: string | null
          token_hash?: string
        }
        Relationships: []
      }
      bank_sms_messages: {
        Row: {
          amount: number | null
          bank: string | null
          candidate_estimate_ids: string[]
          channel: string
          company_id: string
          created_at: string
          dedupe_key: string
          deleted_at: string | null
          deleted_by: string | null
          deposit_record_id: string | null
          deposited_at: string | null
          depositor_name: string | null
          event_id: string | null
          id: string
          looks_like_deposit: boolean
          match_note: string | null
          match_status: string
          matched_estimate_id: string | null
          payment_kind: string | null
          raw_text: string
          received_at: string
          sender: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          bank?: string | null
          candidate_estimate_ids?: string[]
          channel?: string
          company_id: string
          created_at?: string
          dedupe_key: string
          deleted_at?: string | null
          deleted_by?: string | null
          deposit_record_id?: string | null
          deposited_at?: string | null
          depositor_name?: string | null
          event_id?: string | null
          id?: string
          looks_like_deposit?: boolean
          match_note?: string | null
          match_status?: string
          matched_estimate_id?: string | null
          payment_kind?: string | null
          raw_text: string
          received_at?: string
          sender?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number | null
          bank?: string | null
          candidate_estimate_ids?: string[]
          channel?: string
          company_id?: string
          created_at?: string
          dedupe_key?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deposit_record_id?: string | null
          deposited_at?: string | null
          depositor_name?: string | null
          event_id?: string | null
          id?: string
          looks_like_deposit?: boolean
          match_note?: string | null
          match_status?: string
          matched_estimate_id?: string | null
          payment_kind?: string | null
          raw_text?: string
          received_at?: string
          sender?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_sms_messages_deposit_record_id_fkey"
            columns: ["deposit_record_id"]
            isOneToOne: false
            referencedRelation: "deposit_records"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_keys: {
        Row: {
          billing_key: string
          card_company: string | null
          card_number_masked: string | null
          card_type: string | null
          created_at: string
          customer_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_key: string
          card_company?: string | null
          card_number_masked?: string | null
          card_type?: string | null
          created_at?: string
          customer_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_key?: string
          card_company?: string | null
          card_number_masked?: string | null
          card_type?: string | null
          created_at?: string
          customer_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      company_size_presets: {
        Row: {
          created_at: string
          payload: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          payload?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          payload?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      company_sms_senders: {
        Row: {
          aligo_checked_at: string | null
          aligo_last_code: number | null
          aligo_last_message: string | null
          aligo_status: string
          aligo_verified_at: string | null
          aligo_verified_by: string | null
          approved_at: string
          approved_by: string
          company_id: string
          created_at: string
          provider: string
          sender_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aligo_checked_at?: string | null
          aligo_last_code?: number | null
          aligo_last_message?: string | null
          aligo_status?: string
          aligo_verified_at?: string | null
          aligo_verified_by?: string | null
          approved_at: string
          approved_by: string
          company_id: string
          created_at?: string
          provider?: string
          sender_number: string
          updated_at?: string
        }
        Update: {
          aligo_checked_at?: string | null
          aligo_last_code?: number | null
          aligo_last_message?: string | null
          aligo_status?: string
          aligo_verified_at?: string | null
          aligo_verified_by?: string | null
          approved_at?: string
          approved_by?: string
          company_id?: string
          created_at?: string
          provider?: string
          sender_number?: string
          updated_at?: string
        }
        Relationships: []
      }
      deposit_receipt_aliases: {
        Row: {
          alias_key: string
          created_at: string
          event_id: string | null
          record_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alias_key: string
          created_at?: string
          event_id?: string | null
          record_id: string
          user_id: string
        }
        Update: {
          alias_key?: string
          created_at?: string
          event_id?: string | null
          record_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposit_receipt_aliases_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "deposit_records"
            referencedColumns: ["id"]
          },
        ]
      }
      deposit_records: {
        Row: {
          amount: number
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          customer_name: string
          dedupe_key: string
          deposited_at: string | null
          depositor_name: string
          estimate_id: string
          estimate_version: number
          id: string
          linked_evidence_key: string | null
          name_matched: boolean
          notified_at: string | null
          notify_error: string | null
          payment_kind: string
          payment_method: string | null
          raw_text: string | null
          review_note: string | null
          sheet_no: string | null
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          customer_name?: string
          dedupe_key: string
          deposited_at?: string | null
          depositor_name?: string
          estimate_id: string
          estimate_version?: number
          id?: string
          linked_evidence_key?: string | null
          name_matched?: boolean
          notified_at?: string | null
          notify_error?: string | null
          payment_kind?: string
          payment_method?: string | null
          raw_text?: string | null
          review_note?: string | null
          sheet_no?: string | null
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          customer_name?: string
          dedupe_key?: string
          deposited_at?: string | null
          depositor_name?: string
          estimate_id?: string
          estimate_version?: number
          id?: string
          linked_evidence_key?: string | null
          name_matched?: boolean
          notified_at?: string | null
          notify_error?: string | null
          payment_kind?: string
          payment_method?: string | null
          raw_text?: string | null
          review_note?: string | null
          sheet_no?: string | null
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          attempts: number
          created_at: string
          detail: string | null
          id: string
          kind: string
          message: string
          occurred_at: string
          recovery: string
          resolved: boolean
          resolved_at: string | null
          screen: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          message: string
          occurred_at?: string
          recovery?: string
          resolved?: boolean
          resolved_at?: string | null
          screen: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          message?: string
          occurred_at?: string
          recovery?: string
          resolved?: boolean
          resolved_at?: string | null
          screen?: string
          user_id?: string
        }
        Relationships: []
      }
      estimate_deliveries: {
        Row: {
          company_id: string | null
          created_at: string
          delivery_method: string
          error_code: string | null
          error_message: string | null
          estimate_id: string | null
          estimate_version: number | null
          failed_at: string | null
          id: string
          idempotency_key: string | null
          msg_id: string | null
          msg_type: string | null
          provider: string
          provider_message_id: string | null
          provider_result: Json | null
          requested_at: string
          sent_at: string
          sheet_no: string | null
          status: string
          test_mode: boolean
          to_masked: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          delivery_method?: string
          error_code?: string | null
          error_message?: string | null
          estimate_id?: string | null
          estimate_version?: number | null
          failed_at?: string | null
          id?: string
          idempotency_key?: string | null
          msg_id?: string | null
          msg_type?: string | null
          provider?: string
          provider_message_id?: string | null
          provider_result?: Json | null
          requested_at?: string
          sent_at?: string
          sheet_no?: string | null
          status: string
          test_mode?: boolean
          to_masked: string
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          delivery_method?: string
          error_code?: string | null
          error_message?: string | null
          estimate_id?: string | null
          estimate_version?: number | null
          failed_at?: string | null
          id?: string
          idempotency_key?: string | null
          msg_id?: string | null
          msg_type?: string | null
          provider?: string
          provider_message_id?: string | null
          provider_result?: Json | null
          requested_at?: string
          sent_at?: string
          sheet_no?: string | null
          status?: string
          test_mode?: boolean
          to_masked?: string
          user_id?: string | null
        }
        Relationships: []
      }
      estimate_drafts: {
        Row: {
          archive_reason: string | null
          archive_restored_at: string | null
          archived_at: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          deletion_source: string | null
          estimate_id: string
          id: string
          payload: NonNullable<Json>
          revision: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archive_reason?: string | null
          archive_restored_at?: string | null
          archived_at?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          deletion_source?: string | null
          estimate_id: string
          id?: string
          payload?: NonNullable<Json>
          revision?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          archive_reason?: string | null
          archive_restored_at?: string | null
          archived_at?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          deletion_source?: string | null
          estimate_id?: string
          id?: string
          payload?: NonNullable<Json>
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      estimate_purges: {
        Row: {
          estimate_id: string
          purged_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          estimate_id: string
          purged_at?: string
          user_id: string
        }
        Update: {
          estimate_id?: string
          purged_at?: string
          user_id?: string
        }
        Relationships: []
      }
      estimate_staff_shares: {
        Row: {
          company_id: string
          created_at: string
          created_by: string
          estimate_id: string
          expires_at: string
          id: string
          last_opened_at: string | null
          open_count: number
          opened_at: string | null
          revoked_at: string | null
          secure_token_hash: string
          share_method: string
          shared_at: string | null
          staff_name: string | null
          staff_snapshot: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by: string
          estimate_id: string
          expires_at: string
          id?: string
          last_opened_at?: string | null
          open_count?: number
          opened_at?: string | null
          revoked_at?: string | null
          secure_token_hash: string
          share_method?: string
          shared_at?: string | null
          staff_name?: string | null
          staff_snapshot?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string
          estimate_id?: string
          expires_at?: string
          id?: string
          last_opened_at?: string | null
          open_count?: number
          opened_at?: string | null
          revoked_at?: string | null
          secure_token_hash?: string
          share_method?: string
          shared_at?: string | null
          staff_name?: string | null
          staff_snapshot?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      estimate_terms: {
        Row: {
          access_token: string
          archive_reason: string | null
          archive_restored_at: string | null
          archived_at: string | null
          balance_paid: number
          balance_paid_at: string | null
          calendar_archived: boolean
          calendar_archived_at: string | null
          calendar_archived_by: string | null
          calendar_selected: boolean
          cancelled_at: string | null
          cancelled_by: string | null
          card_approval_number: string | null
          card_confirmed_at: string | null
          card_confirmed_by: string | null
          card_requested_at: string | null
          company_phone: string | null
          contact_phone: string | null
          contract_status: string
          created_at: string
          customer_name: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          deletion_source: string | null
          deposit_paid: number
          deposit_paid_at: string | null
          estimate_id: string
          first_viewed_at: string | null
          id: string
          interim_paid: number
          last_viewed_at: string | null
          move_date: string | null
          paid_at: string | null
          payment_amount: number | null
          payment_confirmed_at: string | null
          payment_confirmed_by: string | null
          payment_method: string | null
          payment_note: string | null
          payment_status: string
          planned_interim: number
          reservation_payment_choice: string | null
          sent_at: string | null
          sent_msg_id: string | null
          sheet_no: string | null
          sheet_snapshot: string | null
          sheet_version: number
          storage_origin_completed_at: string | null
          storage_payment_enabled: boolean
          terms_document_id: string | null
          terms_effective_at: string | null
          terms_name: string
          terms_version: string
          terms_viewed_at: string | null
          total: number
          updated_at: string
          user_id: string
          view_count: number
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_token: string
          archive_reason?: string | null
          archive_restored_at?: string | null
          archived_at?: string | null
          balance_paid?: number
          balance_paid_at?: string | null
          calendar_archived?: boolean
          calendar_archived_at?: string | null
          calendar_archived_by?: string | null
          calendar_selected?: boolean
          cancelled_at?: string | null
          cancelled_by?: string | null
          card_approval_number?: string | null
          card_confirmed_at?: string | null
          card_confirmed_by?: string | null
          card_requested_at?: string | null
          company_phone?: string | null
          contact_phone?: string | null
          contract_status?: string
          created_at?: string
          customer_name?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          deletion_source?: string | null
          deposit_paid?: number
          deposit_paid_at?: string | null
          estimate_id: string
          first_viewed_at?: string | null
          id?: string
          interim_paid?: number
          last_viewed_at?: string | null
          move_date?: string | null
          paid_at?: string | null
          payment_amount?: number | null
          payment_confirmed_at?: string | null
          payment_confirmed_by?: string | null
          payment_method?: string | null
          payment_note?: string | null
          payment_status?: string
          planned_interim?: number
          reservation_payment_choice?: string | null
          sent_at?: string | null
          sent_msg_id?: string | null
          sheet_no?: string | null
          sheet_snapshot?: string | null
          sheet_version?: number
          storage_origin_completed_at?: string | null
          storage_payment_enabled?: boolean
          terms_document_id?: string | null
          terms_effective_at?: string | null
          terms_name: string
          terms_version: string
          terms_viewed_at?: string | null
          total?: number
          updated_at?: string
          user_id: string
          view_count?: number
          viewed_at?: string | null
        }
        Update: {
          access_token?: string
          archive_reason?: string | null
          archive_restored_at?: string | null
          archived_at?: string | null
          balance_paid?: number
          balance_paid_at?: string | null
          calendar_archived?: boolean
          calendar_archived_at?: string | null
          calendar_archived_by?: string | null
          calendar_selected?: boolean
          cancelled_at?: string | null
          cancelled_by?: string | null
          card_approval_number?: string | null
          card_confirmed_at?: string | null
          card_confirmed_by?: string | null
          card_requested_at?: string | null
          company_phone?: string | null
          contact_phone?: string | null
          contract_status?: string
          created_at?: string
          customer_name?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          deletion_source?: string | null
          deposit_paid?: number
          deposit_paid_at?: string | null
          estimate_id?: string
          first_viewed_at?: string | null
          id?: string
          interim_paid?: number
          last_viewed_at?: string | null
          move_date?: string | null
          paid_at?: string | null
          payment_amount?: number | null
          payment_confirmed_at?: string | null
          payment_confirmed_by?: string | null
          payment_method?: string | null
          payment_note?: string | null
          payment_status?: string
          planned_interim?: number
          reservation_payment_choice?: string | null
          sent_at?: string | null
          sent_msg_id?: string | null
          sheet_no?: string | null
          sheet_snapshot?: string | null
          sheet_version?: number
          storage_origin_completed_at?: string | null
          storage_payment_enabled?: boolean
          terms_document_id?: string | null
          terms_effective_at?: string | null
          terms_name?: string
          terms_version?: string
          terms_viewed_at?: string | null
          total?: number
          updated_at?: string
          user_id?: string
          view_count?: number
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estimate_terms_terms_document_id_fkey"
            columns: ["terms_document_id"]
            isOneToOne: false
            referencedRelation: "terms_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      experimental_feature_settings: {
        Row: {
          ai_photo_scan: boolean
          ai_video_scan: boolean
          created_at: string
          setting_key: string
          updated_at: string
          updated_by: string | null
          voice_item_input: boolean
        }
        ComputedFields: never
        Insert: {
          ai_photo_scan?: boolean
          ai_video_scan?: boolean
          created_at?: string
          setting_key?: string
          updated_at?: string
          updated_by?: string | null
          voice_item_input?: boolean
        }
        Update: {
          ai_photo_scan?: boolean
          ai_video_scan?: boolean
          created_at?: string
          setting_key?: string
          updated_at?: string
          updated_by?: string | null
          voice_item_input?: boolean
        }
        Relationships: []
      }
      intake_requests: {
        Row: {
          cancelled_at: string | null
          company_id: string
          confirmed_at: string | null
          consent_at: string | null
          created_at: string
          created_by: string
          customer_name: string
          customer_phone: string
          deleted_at: string | null
          draft: NonNullable<Json>
          editing_started_at: string | null
          estimate_completed_at: string | null
          estimate_id: string
          expires_at: string
          first_opened_at: string | null
          first_submitted_at: string | null
          id: string
          last_opened_at: string | null
          last_send_error: string | null
          last_send_method: string | null
          last_sent_at: string | null
          last_submitted_at: string | null
          link_revision: number
          owner_seen_at: string | null
          recovery_dismissed_at: string | null
          second_draft: NonNullable<Json>
          second_submission: NonNullable<Json>
          second_token_enc: string | null
          second_token_hash: string | null
          shared_destination: NonNullable<Json>
          source_estimate_id: string | null
          status: string
          submission: NonNullable<Json>
          submit_count: number
          token_enc: string | null
          token_hash: string
          updated_at: string
          visit_completed_at: string | null
          visit_customer_confirmed_at: string | null
          visit_date: string | null
          visit_memo: string | null
          visit_sms_confirmed_at: string | null
          visit_sms_opened_at: string | null
          visit_status: string
          visit_time: string | null
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          company_id: string
          confirmed_at?: string | null
          consent_at?: string | null
          created_at?: string
          created_by: string
          customer_name: string
          customer_phone: string
          deleted_at?: string | null
          draft?: NonNullable<Json>
          editing_started_at?: string | null
          estimate_completed_at?: string | null
          estimate_id: string
          expires_at: string
          first_opened_at?: string | null
          first_submitted_at?: string | null
          id?: string
          last_opened_at?: string | null
          last_send_error?: string | null
          last_send_method?: string | null
          last_sent_at?: string | null
          last_submitted_at?: string | null
          link_revision?: number
          owner_seen_at?: string | null
          recovery_dismissed_at?: string | null
          second_draft?: NonNullable<Json>
          second_submission?: NonNullable<Json>
          second_token_enc?: string | null
          second_token_hash?: string | null
          shared_destination?: NonNullable<Json>
          source_estimate_id?: string | null
          status?: string
          submission?: NonNullable<Json>
          submit_count?: number
          token_enc?: string | null
          token_hash: string
          updated_at?: string
          visit_completed_at?: string | null
          visit_customer_confirmed_at?: string | null
          visit_date?: string | null
          visit_memo?: string | null
          visit_sms_confirmed_at?: string | null
          visit_sms_opened_at?: string | null
          visit_status?: string
          visit_time?: string | null
        }
        Update: {
          cancelled_at?: string | null
          company_id?: string
          confirmed_at?: string | null
          consent_at?: string | null
          created_at?: string
          created_by?: string
          customer_name?: string
          customer_phone?: string
          deleted_at?: string | null
          draft?: NonNullable<Json>
          editing_started_at?: string | null
          estimate_completed_at?: string | null
          estimate_id?: string
          expires_at?: string
          first_opened_at?: string | null
          first_submitted_at?: string | null
          id?: string
          last_opened_at?: string | null
          last_send_error?: string | null
          last_send_method?: string | null
          last_sent_at?: string | null
          last_submitted_at?: string | null
          link_revision?: number
          owner_seen_at?: string | null
          recovery_dismissed_at?: string | null
          second_draft?: NonNullable<Json>
          second_submission?: NonNullable<Json>
          second_token_enc?: string | null
          second_token_hash?: string | null
          shared_destination?: NonNullable<Json>
          source_estimate_id?: string | null
          status?: string
          submission?: NonNullable<Json>
          submit_count?: number
          token_enc?: string | null
          token_hash?: string
          updated_at?: string
          visit_completed_at?: string | null
          visit_customer_confirmed_at?: string | null
          visit_date?: string | null
          visit_memo?: string | null
          visit_sms_confirmed_at?: string | null
          visit_sms_opened_at?: string | null
          visit_status?: string
          visit_time?: string | null
        }
        Relationships: []
      }
      item_icons: {
        Row: {
          active: boolean
          cat: string
          category_group: string
          created_at: string
          created_by: string
          customer_category: string | null
          customer_deleted_at: string | null
          customer_disposal_allowed: boolean
          customer_key: string | null
          customer_name: string | null
          customer_only: boolean
          customer_order: number
          customer_room: string[]
          customer_size: string
          customer_visible: boolean | null
          default_volume: number
          display_name: string
          from_photo: boolean
          generation_id: string | null
          generation_prompt: string | null
          id: string
          image_path: string | null
          image_url: string | null
          intake_disposal_allowed: boolean
          intake_rooms: string[]
          intake_sort: number
          intake_visible: boolean
          is_generated: boolean
          item_id: string
          metadata: NonNullable<Json>
          name: string
          norm_name: string
          normalized_name: string
          original_name: string | null
          prompt: string | null
          requested_name: string | null
          room: string | null
          size_label: string
          sort_order: number
          source: string
          status: string
          storage_path: string | null
          subcategory_group: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cat?: string
          category_group: string
          created_at?: string
          created_by: string
          customer_category?: string | null
          customer_deleted_at?: string | null
          customer_disposal_allowed?: boolean
          customer_key?: string | null
          customer_name?: string | null
          customer_only?: boolean
          customer_order?: number
          customer_room?: string[]
          customer_size?: string
          customer_visible?: boolean | null
          default_volume?: number
          display_name: string
          from_photo?: boolean
          generation_id?: string | null
          generation_prompt?: string | null
          id?: string
          image_path?: string | null
          image_url?: string | null
          intake_disposal_allowed?: boolean
          intake_rooms?: string[]
          intake_sort?: number
          intake_visible?: boolean
          is_generated?: boolean
          item_id: string
          metadata?: NonNullable<Json>
          name: string
          norm_name: string
          normalized_name: string
          original_name?: string | null
          prompt?: string | null
          requested_name?: string | null
          room?: string | null
          size_label?: string
          sort_order?: number
          source?: string
          status?: string
          storage_path?: string | null
          subcategory_group?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          cat?: string
          category_group?: string
          created_at?: string
          created_by?: string
          customer_category?: string | null
          customer_deleted_at?: string | null
          customer_disposal_allowed?: boolean
          customer_key?: string | null
          customer_name?: string | null
          customer_only?: boolean
          customer_order?: number
          customer_room?: string[]
          customer_size?: string
          customer_visible?: boolean | null
          default_volume?: number
          display_name?: string
          from_photo?: boolean
          generation_id?: string | null
          generation_prompt?: string | null
          id?: string
          image_path?: string | null
          image_url?: string | null
          intake_disposal_allowed?: boolean
          intake_rooms?: string[]
          intake_sort?: number
          intake_visible?: boolean
          is_generated?: boolean
          item_id?: string
          metadata?: NonNullable<Json>
          name?: string
          norm_name?: string
          normalized_name?: string
          original_name?: string | null
          prompt?: string | null
          requested_name?: string | null
          room?: string | null
          size_label?: string
          sort_order?: number
          source?: string
          status?: string
          storage_path?: string | null
          subcategory_group?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      move_reminders: {
        Row: {
          accepted_at: string | null
          aligo_message_id: string | null
          auto_retried: boolean
          company_id: string
          company_phone: string | null
          created_at: string
          customer_name: string
          customer_phone: string
          customer_viewed_at: string | null
          delivered_at: string | null
          delivery_type: string
          error_code: string | null
          error_reason: string | null
          estimate_id: string
          estimate_terms_id: string | null
          failed_at: string | null
          from_address: string | null
          id: string
          idempotency_key: string
          last_checked_at: string | null
          last_viewed_at: string | null
          message_snapshot: string | null
          message_type: string | null
          missed_reason: string | null
          move_date: string
          processing_at: string | null
          provider: string
          provider_message_id: string | null
          provider_response: Json | null
          requested_at: string | null
          retry_count: number
          scheduled_at: string
          scheduled_date: string
          sent_at: string | null
          start_time: string | null
          status: string
          to_address: string | null
          to_masked: string | null
          updated_at: string
          user_id: string
          view_count: number
          view_token: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          aligo_message_id?: string | null
          auto_retried?: boolean
          company_id: string
          company_phone?: string | null
          created_at?: string
          customer_name?: string
          customer_phone?: string
          customer_viewed_at?: string | null
          delivered_at?: string | null
          delivery_type?: string
          error_code?: string | null
          error_reason?: string | null
          estimate_id: string
          estimate_terms_id?: string | null
          failed_at?: string | null
          from_address?: string | null
          id?: string
          idempotency_key: string
          last_checked_at?: string | null
          last_viewed_at?: string | null
          message_snapshot?: string | null
          message_type?: string | null
          missed_reason?: string | null
          move_date: string
          processing_at?: string | null
          provider?: string
          provider_message_id?: string | null
          provider_response?: Json | null
          requested_at?: string | null
          retry_count?: number
          scheduled_at: string
          scheduled_date: string
          sent_at?: string | null
          start_time?: string | null
          status?: string
          to_address?: string | null
          to_masked?: string | null
          updated_at?: string
          user_id: string
          view_count?: number
          view_token?: string | null
        }
        Update: {
          accepted_at?: string | null
          aligo_message_id?: string | null
          auto_retried?: boolean
          company_id?: string
          company_phone?: string | null
          created_at?: string
          customer_name?: string
          customer_phone?: string
          customer_viewed_at?: string | null
          delivered_at?: string | null
          delivery_type?: string
          error_code?: string | null
          error_reason?: string | null
          estimate_id?: string
          estimate_terms_id?: string | null
          failed_at?: string | null
          from_address?: string | null
          id?: string
          idempotency_key?: string
          last_checked_at?: string | null
          last_viewed_at?: string | null
          message_snapshot?: string | null
          message_type?: string | null
          missed_reason?: string | null
          move_date?: string
          processing_at?: string | null
          provider?: string
          provider_message_id?: string | null
          provider_response?: Json | null
          requested_at?: string | null
          retry_count?: number
          scheduled_at?: string
          scheduled_date?: string
          sent_at?: string | null
          start_time?: string | null
          status?: string
          to_address?: string | null
          to_masked?: string | null
          updated_at?: string
          user_id?: string
          view_count?: number
          view_token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "move_reminders_estimate_terms_id_fkey"
            columns: ["estimate_terms_id"]
            isOneToOne: false
            referencedRelation: "estimate_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_notifications: {
        Row: {
          body: string
          company_id: string
          created_at: string
          dedupe_key: string
          deleted_at: string | null
          id: string
          kind: string
          push_error: string | null
          pushed_at: string | null
          read_at: string | null
          ref_id: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          company_id: string
          created_at?: string
          dedupe_key: string
          deleted_at?: string | null
          id?: string
          kind: string
          push_error?: string | null
          pushed_at?: string | null
          read_at?: string | null
          ref_id: string
          title: string
          url?: string
        }
        Update: {
          body?: string
          company_id?: string
          created_at?: string
          dedupe_key?: string
          deleted_at?: string | null
          id?: string
          kind?: string
          push_error?: string | null
          pushed_at?: string | null
          read_at?: string | null
          ref_id?: string
          title?: string
          url?: string
        }
        Relationships: []
      }
      payapp_events: {
        Row: {
          amount: number
          mul_no: string
          order_id: string
          paid_at: string | null
          pay_state: string
          received_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          mul_no: string
          order_id: string
          paid_at?: string | null
          pay_state: string
          received_at?: string
        }
        Update: {
          amount?: number
          mul_no?: string
          order_id?: string
          paid_at?: string | null
          pay_state?: string
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payapp_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "payapp_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payapp_notice_audit: {
        Row: {
          amount: number
          mul_no: string
          order_id: string
          orig_mul_no: string | null
          orig_price: number | null
          paid_at: string | null
          pay_state: string
          received_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          mul_no: string
          order_id: string
          orig_mul_no?: string | null
          orig_price?: number | null
          paid_at?: string | null
          pay_state: string
          received_at?: string
        }
        Update: {
          amount?: number
          mul_no?: string
          order_id?: string
          orig_mul_no?: string | null
          orig_price?: number | null
          paid_at?: string | null
          pay_state?: string
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payapp_notice_audit_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "payapp_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payapp_orders: {
        Row: {
          amount: number
          canceled_at: string | null
          consent_snapshot: Json | null
          consented_at: string
          created_at: string
          first_paid_at: string | null
          id: string
          last_paid_at: string | null
          payurl: string | null
          policy_version: string | null
          rebill_expire: string | null
          rebill_no: string | null
          request_date: string | null
          requested_at: string | null
          requested_day: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          canceled_at?: string | null
          consent_snapshot?: Json | null
          consented_at?: string
          created_at?: string
          first_paid_at?: string | null
          id?: string
          last_paid_at?: string | null
          payurl?: string | null
          policy_version?: string | null
          rebill_expire?: string | null
          rebill_no?: string | null
          request_date?: string | null
          requested_at?: string | null
          requested_day: number
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          canceled_at?: string | null
          consent_snapshot?: Json | null
          consented_at?: string
          created_at?: string
          first_paid_at?: string | null
          id?: string
          last_paid_at?: string | null
          payurl?: string | null
          policy_version?: string | null
          rebill_expire?: string | null
          rebill_no?: string | null
          request_date?: string | null
          requested_at?: string | null
          requested_day?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payapp_orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payapp_test_subscriptions: {
        Row: {
          state: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          state?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          state?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          fail_reason: string | null
          id: string
          method: string
          next_billing_at: string | null
          order_id: string | null
          paid_at: string
          payment_key: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          provider: string | null
          receipt_no: string | null
          status: string
          test_mode: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          fail_reason?: string | null
          id?: string
          method?: string
          next_billing_at?: string | null
          order_id?: string | null
          paid_at?: string
          payment_key?: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          provider?: string | null
          receipt_no?: string | null
          status?: string
          test_mode?: boolean
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          fail_reason?: string | null
          id?: string
          method?: string
          next_billing_at?: string | null
          order_id?: string | null
          paid_at?: string
          payment_key?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          provider?: string | null
          receipt_no?: string | null
          status?: string
          test_mode?: boolean
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          bank_account: string | null
          bank_holder: string | null
          bank_name: string | null
          business_number: string | null
          cert_path: string | null
          company_name: string | null
          consent_version: string | null
          created_at: string
          favorite_item_ids: string[]
          id: string
          intake_item_settings: NonNullable<Json>
          item_layout: NonNullable<Json>
          item_name_overrides: NonNullable<Json>
          marketing_accepted: boolean | null
          marketing_accepted_at: string | null
          owner_name: string | null
          phone: string | null
          privacy_accepted_at: string | null
          sms_template: string | null
          staff_name: string | null
          staff_phone: string | null
          stamp_path: string | null
          terms_accepted_at: string | null
          truck35_price: number | null
          updated_at: string
          worker_contacts: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          bank_account?: string | null
          bank_holder?: string | null
          bank_name?: string | null
          business_number?: string | null
          cert_path?: string | null
          company_name?: string | null
          consent_version?: string | null
          created_at?: string
          favorite_item_ids?: string[]
          id: string
          intake_item_settings?: NonNullable<Json>
          item_layout?: NonNullable<Json>
          item_name_overrides?: NonNullable<Json>
          marketing_accepted?: boolean | null
          marketing_accepted_at?: string | null
          owner_name?: string | null
          phone?: string | null
          privacy_accepted_at?: string | null
          sms_template?: string | null
          staff_name?: string | null
          staff_phone?: string | null
          stamp_path?: string | null
          terms_accepted_at?: string | null
          truck35_price?: number | null
          updated_at?: string
          worker_contacts?: NonNullable<Json>
        }
        Update: {
          bank_account?: string | null
          bank_holder?: string | null
          bank_name?: string | null
          business_number?: string | null
          cert_path?: string | null
          company_name?: string | null
          consent_version?: string | null
          created_at?: string
          favorite_item_ids?: string[]
          id?: string
          intake_item_settings?: NonNullable<Json>
          item_layout?: NonNullable<Json>
          item_name_overrides?: NonNullable<Json>
          marketing_accepted?: boolean | null
          marketing_accepted_at?: string | null
          owner_name?: string | null
          phone?: string | null
          privacy_accepted_at?: string | null
          sms_template?: string | null
          staff_name?: string | null
          staff_phone?: string | null
          stamp_path?: string | null
          terms_accepted_at?: string | null
          truck35_price?: number | null
          updated_at?: string
          worker_contacts?: NonNullable<Json>
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reminder_job_runs: {
        Row: {
          checked: number
          created_at: string
          failed: number
          id: string
          job: string
          missed: number
          note: string | null
          picked: number
          ran_at: string
          sent: number
        }
        ComputedFields: never
        Insert: {
          checked?: number
          created_at?: string
          failed?: number
          id?: string
          job: string
          missed?: number
          note?: string | null
          picked?: number
          ran_at?: string
          sent?: number
        }
        Update: {
          checked?: number
          created_at?: string
          failed?: number
          id?: string
          job?: string
          missed?: number
          note?: string | null
          picked?: number
          ran_at?: string
          sent?: number
        }
        Relationships: []
      }
      room_scans: {
        Row: {
          analyzed_at: string | null
          applied_at: string | null
          attempts: number
          created_at: string
          error_message: string | null
          estimate_id: string
          id: string
          photo_hash: string | null
          photo_path: string
          result: NonNullable<Json>
          room: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analyzed_at?: string | null
          applied_at?: string | null
          attempts?: number
          created_at?: string
          error_message?: string | null
          estimate_id: string
          id?: string
          photo_hash?: string | null
          photo_path: string
          result?: NonNullable<Json>
          room: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          analyzed_at?: string | null
          applied_at?: string | null
          attempts?: number
          created_at?: string
          error_message?: string | null
          estimate_id?: string
          id?: string
          photo_hash?: string | null
          photo_path?: string
          result?: NonNullable<Json>
          room?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scan_feedback: {
        Row: {
          action: string
          box: Json | null
          confidence: number | null
          created_at: string
          detected_item_id: string | null
          detected_name: string
          final_item_id: string | null
          final_name: string | null
          final_qty: number | null
          id: string
          room: string | null
          scan_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          box?: Json | null
          confidence?: number | null
          created_at?: string
          detected_item_id?: string | null
          detected_name: string
          final_item_id?: string | null
          final_name?: string | null
          final_qty?: number | null
          id?: string
          room?: string | null
          scan_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          box?: Json | null
          confidence?: number | null
          created_at?: string
          detected_item_id?: string | null
          detected_name?: string
          final_item_id?: string | null
          final_name?: string | null
          final_qty?: number | null
          id?: string
          room?: string | null
          scan_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      service_fix_notices: {
        Row: {
          created_at: string
          created_by: string | null
          error_log_id: string | null
          error_message: string | null
          failed_at: string | null
          id: string
          provider_message_id: string | null
          sent_at: string | null
          source: string
          status: string
          summary: string
          title: string
          to_masked: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          error_log_id?: string | null
          error_message?: string | null
          failed_at?: string | null
          id?: string
          provider_message_id?: string | null
          sent_at?: string | null
          source?: string
          status?: string
          summary: string
          title: string
          to_masked?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          error_log_id?: string | null
          error_message?: string | null
          failed_at?: string | null
          id?: string
          provider_message_id?: string | null
          sent_at?: string | null
          source?: string
          status?: string
          summary?: string
          title?: string
          to_masked?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_fix_notices_error_log_id_fkey"
            columns: ["error_log_id"]
            isOneToOne: false
            referencedRelation: "error_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      service_ops_settings: {
        Row: {
          id: boolean
          notice_phone: string | null
          notify_enabled: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          notice_phone?: string | null
          notify_enabled?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          notice_phone?: string | null
          notify_enabled?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      sms_usage: {
        Row: {
          created_at: string
          free_used: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          free_used?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          free_used?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sms_usage_events: {
        Row: {
          created_at: string
          idempotency_key: string
          recipients: number
          state: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          idempotency_key: string
          recipients?: number
          state?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          idempotency_key?: string
          recipients?: number
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string
          current_period_start: string
          id: string
          interval: string
          payapp_order_id: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          price: number
          status: Database["public"]["Enums"]["sub_status"]
          trial_ends_at: string | null
          trial_phone_verified_at: string | null
          trial_started_at: string | null
          trial_verification_required: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          id?: string
          interval?: string
          payapp_order_id?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          price?: number
          status?: Database["public"]["Enums"]["sub_status"]
          trial_ends_at?: string | null
          trial_phone_verified_at?: string | null
          trial_started_at?: string | null
          trial_verification_required?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          id?: string
          interval?: string
          payapp_order_id?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          price?: number
          status?: Database["public"]["Enums"]["sub_status"]
          trial_ends_at?: string | null
          trial_phone_verified_at?: string | null
          trial_started_at?: string | null
          trial_verification_required?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_payapp_order_id_fkey"
            columns: ["payapp_order_id"]
            isOneToOne: false
            referencedRelation: "payapp_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      terms_acceptances: {
        Row: {
          accept_method: string
          accepted: boolean
          accepted_at: string
          cancelled_at: string | null
          cancelled_by: string | null
          confirmed_by: string
          confirmed_by_user_id: string | null
          created_at: string
          estimate_id: string
          estimate_snapshot: string | null
          estimate_terms_id: string
          id: string
          reservation_status: string
          sent_at: string | null
          sent_msg_id: string | null
          sheet_version: number
          terms_effective_at: string | null
          terms_name: string
          terms_snapshot: string
          terms_version: string
          token_hint: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accept_method?: string
          accepted?: boolean
          accepted_at?: string
          cancelled_at?: string | null
          cancelled_by?: string | null
          confirmed_by?: string
          confirmed_by_user_id?: string | null
          created_at?: string
          estimate_id: string
          estimate_snapshot?: string | null
          estimate_terms_id: string
          id?: string
          reservation_status?: string
          sent_at?: string | null
          sent_msg_id?: string | null
          sheet_version?: number
          terms_effective_at?: string | null
          terms_name: string
          terms_snapshot: string
          terms_version: string
          token_hint?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accept_method?: string
          accepted?: boolean
          accepted_at?: string
          cancelled_at?: string | null
          cancelled_by?: string | null
          confirmed_by?: string
          confirmed_by_user_id?: string | null
          created_at?: string
          estimate_id?: string
          estimate_snapshot?: string | null
          estimate_terms_id?: string
          id?: string
          reservation_status?: string
          sent_at?: string | null
          sent_msg_id?: string | null
          sheet_version?: number
          terms_effective_at?: string | null
          terms_name?: string
          terms_snapshot?: string
          terms_version?: string
          token_hint?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "terms_acceptances_estimate_terms_id_fkey"
            columns: ["estimate_terms_id"]
            isOneToOne: true
            referencedRelation: "estimate_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      terms_documents: {
        Row: {
          body: string
          created_at: string
          effective_at: string
          id: string
          name: string
          source: string
          summary: NonNullable<Json>
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          effective_at: string
          id?: string
          name: string
          source: string
          summary?: NonNullable<Json>
          updated_at?: string
          version: string
        }
        Update: {
          body?: string
          created_at?: string
          effective_at?: string
          id?: string
          name?: string
          source?: string
          summary?: NonNullable<Json>
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      trial_identities: {
        Row: {
          created_at: string
          first_user_id: string
          identity_hash: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_user_id: string
          identity_hash: string
          kind: string
        }
        Update: {
          created_at?: string
          first_user_id?: string
          identity_hash?: string
          kind?: string
        }
        Relationships: []
      }
      trial_phone_codes: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          phone_hash: string
          user_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          phone_hash: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          phone_hash?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      trial_reviews: {
        Row: {
          created_at: string
          id: string
          identity_hash: string | null
          reason: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          identity_hash?: string | null
          reason: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          identity_hash?: string | null
          reason?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_estimate_total: {
        Args: {
          p_estimate_id: string
          p_expected_total: number
          p_revision: number
          p_total: number
        }
        Returns: Json
      }
      apply_payapp_event: {
        Args: {
          p_amount: number
          p_mul: string
          p_next?: string
          p_order: string
          p_paid?: string
          p_rebill: string
          p_state: string
          p_user: string
        }
        Returns: Json
      }
      apply_payapp_event_internal: {
        Args: {
          p_amount: number
          p_mul: string
          p_next: string
          p_order: string
          p_paid: string
          p_rebill: string
          p_state: string
          p_user: string
        }
        Returns: Json
      }
      apply_payapp_notice: {
        Args: {
          p_amount: number
          p_mul: string
          p_next?: string
          p_order: string
          p_orig_mul?: string
          p_orig_price?: number
          p_paid?: string
          p_rebill: string
          p_state: string
          p_user: string
        }
        Returns: Json
      }
      auto_archive_past_estimate_notices: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cancel_contract: { Args: { _terms_id: string }; Returns: Json }
      cancel_reservation: { Args: { _terms_id: string }; Returns: boolean }
      cancel_reservation_all: { Args: { _terms_id: string }; Returns: Json }
      cancel_reservation_all_for: {
        Args: { _terms_id: string; _user_id: string }
        Returns: Json
      }
      claim_customer_balance: {
        Args: { p_confirmed: boolean; p_seen: number; p_token: string }
        Returns: Json
      }
      claim_customer_interim: {
        Args: {
          p_amount: number
          p_confirmed: boolean
          p_seen: number
          p_token: string
        }
        Returns: Json
      }
      claim_move_reminders: {
        Args: { _limit?: number }
        Returns: {
          accepted_at: string | null
          aligo_message_id: string | null
          auto_retried: boolean
          company_id: string
          company_phone: string | null
          created_at: string
          customer_name: string
          customer_phone: string
          customer_viewed_at: string | null
          delivered_at: string | null
          delivery_type: string
          error_code: string | null
          error_reason: string | null
          estimate_id: string
          estimate_terms_id: string | null
          failed_at: string | null
          from_address: string | null
          id: string
          idempotency_key: string
          last_checked_at: string | null
          last_viewed_at: string | null
          message_snapshot: string | null
          message_type: string | null
          missed_reason: string | null
          move_date: string
          processing_at: string | null
          provider: string
          provider_message_id: string | null
          provider_response: Json | null
          requested_at: string | null
          retry_count: number
          scheduled_at: string
          scheduled_date: string
          sent_at: string | null
          start_time: string | null
          status: string
          to_address: string | null
          to_masked: string | null
          updated_at: string
          user_id: string
          view_count: number
          view_token: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "move_reminders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_trial_identity: {
        Args: { _business: string; _phone: string }
        Returns: Json
      }
      claim_trial_identity_for: {
        Args: { _business: string; _phone: string; _user_id: string }
        Returns: Json
      }
      complete_estimate_payment: {
        Args: {
          _approval?: string
          _estimate_id: string
          _method: string
          _note?: string
          _receipt_id?: string
        }
        Returns: Json
      }
      complete_receipted_estimate: {
        Args: { _estimate_id: string; _note?: string }
        Returns: Json
      }
      confirm_free_sms: {
        Args: { _key: string; _user_id: string }
        Returns: undefined
      }
      confirm_onsite_card: {
        Args: {
          _complete?: boolean
          _terminal_confirmed?: boolean
          _terms_id: string
        }
        Returns: Json
      }
      confirm_owner_bank_balance: {
        Args: {
          _estimate_id: string
          _expected_amount: number
          _owner_reviewed?: boolean
        }
        Returns: Json
      }
      confirm_owner_interim: {
        Args: {
          p_amount: number
          p_estimate: string
          p_key: string
          p_receipt?: string
          p_reviewed: boolean
        }
        Returns: Json
      }
      confirm_payment_receipt: {
        Args: { _note?: string; _receipt_id: string }
        Returns: Json
      }
      confirm_reservation_atomic: {
        Args: {
          _accept_method: string
          _estimate_snapshot: string
          _terms_id: string
          _terms_snapshot: string
          _token_hint: string
          _user_agent: string
        }
        Returns: Json
      }
      delete_intake_request: { Args: { p_request_id: string }; Returns: Json }
      disable_worker_contact: { Args: { _id: string }; Returns: boolean }
      dismiss_owner_deleted_intake_request: {
        Args: { p_request_id: string }
        Returns: Json
      }
      ensure_intake_house_link: {
        Args: {
          p_company: string
          p_enc: string
          p_hash: string
          p_request: string
        }
        Returns: Json
      }
      estimate_unpaid_notice_due: {
        Args: { _est: string; _today: string; _user: string }
        Returns: boolean
      }
      finalize_intake_estimate: {
        Args: { p_estimate_id: string; p_payload: Json; p_revision: number }
        Returns: Json
      }
      finish_payapp_cancel: {
        Args: { p_order: string; p_user: string }
        Returns: undefined
      }
      has_confirmed_calendar_deposit: {
        Args: { p_company: string; p_estimate: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hide_bank_sms: { Args: { p_message_id: string }; Returns: Json }
      is_super_admin: { Args: { _user_id?: string }; Returns: boolean }
      list_owner_deleted_estimates: {
        Args: { p_offset?: number }
        Returns: Json
      }
      list_owner_deleted_intake_requests: {
        Args: { p_offset?: number }
        Returns: Json
      }
      list_worker_contacts: { Args: Record<PropertyKey, never>; Returns: Json }
      mark_reminder_viewed: { Args: { _token: string }; Returns: Json }
      owner_confirm_contract: {
        Args: {
          _contact_phone?: string
          _customer_name: string
          _estimate_id: string
          _estimate_snapshot: string
          _move_date: string
          _sheet_no: string
          _sheet_version: number
          _total: number
        }
        Returns: Json
      }
      payapp_fixed_next: {
        Args: { p_day: number; p_paid: string; p_request: string }
        Returns: string
      }
      purge_owner_deleted_intake_request: {
        Args: { p_request_id: string }
        Returns: Json
      }
      read_estimate_payments: {
        Args: { p_company: string; p_estimates: string[] }
        Returns: {
          balance_paid: number
          deposit_paid: number
          deposit_paid_at: string
          estimate_id: string
          payment_status: string
          total: number
        }[]
      }
      read_storage_payments: {
        Args: { p_company: string; p_estimates: string[] }
        Returns: {
          estimate_id: string
          interim_paid: number
          planned_interim: number
          storage_origin_completed_at: string
        }[]
      }
      record_bank_receipt: {
        Args: {
          p_amount: number
          p_company: string
          p_dedupe: string
          p_deposited_at: string
          p_depositor: string
          p_estimate: string
          p_kind: string
          p_name_matched: boolean
          p_note: string
          p_raw: string
          p_source: string
        }
        Returns: Json
      }
      record_bank_receipt_v2: {
        Args: {
          p_amount: number
          p_company: string
          p_dedupe: string
          p_deposited_at: string
          p_depositor: string
          p_estimate: string
          p_event: string
          p_evidence: string
          p_kind: string
          p_name_matched: boolean
          p_note: string
          p_raw: string
          p_source: string
        }
        Returns: Json
      }
      reject_payapp_registration: {
        Args: { p_order: string; p_user: string }
        Returns: undefined
      }
      release_free_sms: {
        Args: { _key: string; _user_id: string }
        Returns: Json
      }
      remove_customer_selected_item: {
        Args: { p_item_id: string; p_request_id: string; p_room: string }
        Returns: Json
      }
      request_reservation_payment: {
        Args: {
          _accept_method: string
          _choice: string
          _estimate_snapshot: string
          _terms_id: string
          _terms_snapshot: string
          _token_hint: string
          _user_agent: string
        }
        Returns: Json
      }
      reserve_free_sms: {
        Args: { _count?: number; _key: string; _user_id: string }
        Returns: Json
      }
      reserve_payapp_order: {
        Args: { p_day: number; p_user: string }
        Returns: Json
      }
      reserve_payapp_order_v2: {
        Args: {
          p_expire: string
          p_policy: string
          p_request: string
          p_resume?: string
          p_user: string
        }
        Returns: Json
      }
      restore_owner_deleted_estimate: {
        Args: { p_estimate_id: string }
        Returns: Json
      }
      restore_owner_deleted_intake_request: {
        Args: { p_request_id: string }
        Returns: Json
      }
      restore_owner_intake_visit: {
        Args: {
          p_request_id: string
          p_visit_date: string
          p_visit_time: string
        }
        Returns: Json
      }
      resume_intake_estimate: {
        Args: { p_initial: Json; p_request_id: string }
        Returns: Json
      }
      retire_unconverted_intake_drafts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      run_unpaid_estimate_cleanup: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      save_customer_catalog_order: {
        Args: { ids: string[] }
        Returns: undefined
      }
      save_edited_estimate_sheet: {
        Args: { p_estimate_id: string; p_payload: Json; p_revision: number }
        Returns: Json
      }
      save_intake_house_link: {
        Args: {
          p_company: string
          p_destination: Json
          p_expected: number
          p_form: Json
          p_origin: number
          p_payload: Json
          p_request: string
          p_submit: boolean
        }
        Returns: Json
      }
      save_payapp_test_state: {
        Args: { p_expected: Json; p_next: Json }
        Returns: Json
      }
      save_worker_contact: { Args: { _contact: Json }; Returns: Json }
      sms_free_limit: { Args: Record<PropertyKey, never>; Returns: number }
      sms_quota: { Args: { _user_id?: string }; Returns: Json }
      soft_delete_estimate: {
        Args: { _estimate_id: string; _reason?: string; _source?: string }
        Returns: Json
      }
      soft_delete_estimate_with_intake: {
        Args: { _estimate_id: string; _reason?: string; _source?: string }
        Returns: Json
      }
      start_storage_interim: {
        Args: { p_confirmed: boolean; p_estimate: string }
        Returns: Json
      }
      start_verified_trial: {
        Args: { _days: number; _phone_hash: string; _user_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user" | "super_admin" | "subscriber"
      plan_tier: "free" | "basic" | "pro"
      sub_status: "trialing" | "active" | "past_due" | "canceled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "super_admin", "subscriber"],
      plan_tier: ["free", "basic", "pro"],
      sub_status: ["trialing", "active", "past_due", "canceled"],
    },
  },
} as const
