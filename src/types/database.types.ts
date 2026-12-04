export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          after: Json | null;
          before: Json | null;
          created_at: string;
          entity: string;
          entity_id: string | null;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          after?: Json | null;
          before?: Json | null;
          created_at?: string;
          entity: string;
          entity_id?: string | null;
          id?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          after?: Json | null;
          before?: Json | null;
          created_at?: string;
          entity?: string;
          entity_id?: string | null;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
        ];
      };
      behavior_ratings: {
        Row: {
          created_at: string;
          id: string;
          month: string;
          note: string | null;
          rated_by: string;
          recruiter_id: string;
          score: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          month: string;
          note?: string | null;
          rated_by: string;
          recruiter_id: string;
          score: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          month?: string;
          note?: string | null;
          rated_by?: string;
          recruiter_id?: string;
          score?: number;
        };
        Relationships: [
          {
            foreignKeyName: "behavior_ratings_rated_by_fkey";
            columns: ["rated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "behavior_ratings_rated_by_fkey";
            columns: ["rated_by"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
          {
            foreignKeyName: "behavior_ratings_recruiter_id_fkey";
            columns: ["recruiter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "behavior_ratings_recruiter_id_fkey";
            columns: ["recruiter_id"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
        ];
      };
      call_logs: {
        Row: {
          called_at: string;
          candidate_id: string;
          created_at: string;
          id: string;
          next_followup_at: string | null;
          note: string | null;
          outcome: Database["public"]["Enums"]["call_outcome"];
          recruiter_id: string;
        };
        ComputedFields: never;
        Insert: {
          called_at?: string;
          candidate_id: string;
          created_at?: string;
          id?: string;
          next_followup_at?: string | null;
          note?: string | null;
          outcome: Database["public"]["Enums"]["call_outcome"];
          recruiter_id: string;
        };
        Update: {
          called_at?: string;
          candidate_id?: string;
          created_at?: string;
          id?: string;
          next_followup_at?: string | null;
          note?: string | null;
          outcome?: Database["public"]["Enums"]["call_outcome"];
          recruiter_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "call_logs_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_logs_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "v_candidates_safe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_logs_recruiter_id_fkey";
            columns: ["recruiter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_logs_recruiter_id_fkey";
            columns: ["recruiter_id"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
        ];
      };
      candidate_events: {
        Row: {
          actor_id: string;
          candidate_id: string;
          created_at: string;
          event_type: string;
          from_stage: Database["public"]["Enums"]["candidate_stage"] | null;
          id: string;
          note: string | null;
          occurred_at: string;
          paper_ref: string | null;
          recorded_at: string;
          to_stage: Database["public"]["Enums"]["candidate_stage"] | null;
        };
        ComputedFields: never;
        Insert: {
          actor_id: string;
          candidate_id: string;
          created_at?: string;
          event_type: string;
          from_stage?: Database["public"]["Enums"]["candidate_stage"] | null;
          id?: string;
          note?: string | null;
          occurred_at?: string;
          paper_ref?: string | null;
          recorded_at?: string;
          to_stage?: Database["public"]["Enums"]["candidate_stage"] | null;
        };
        Update: {
          actor_id?: string;
          candidate_id?: string;
          created_at?: string;
          event_type?: string;
          from_stage?: Database["public"]["Enums"]["candidate_stage"] | null;
          id?: string;
          note?: string | null;
          occurred_at?: string;
          paper_ref?: string | null;
          recorded_at?: string;
          to_stage?: Database["public"]["Enums"]["candidate_stage"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "candidate_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidate_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
          {
            foreignKeyName: "candidate_events_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidate_events_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "v_candidates_safe";
            referencedColumns: ["id"];
          },
        ];
      };
      candidates: {
        Row: {
          created_at: string;
          full_name: string | null;
          id: string;
          job_id: string;
          owner_id: string;
          phone_e164: string;
          phone_raw: string;
          request_id: string;
          source_id: string;
          stage: Database["public"]["Enums"]["candidate_stage"];
          stage_changed_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          full_name?: string | null;
          id?: string;
          job_id: string;
          owner_id: string;
          phone_e164: string;
          phone_raw: string;
          request_id: string;
          source_id: string;
          stage?: Database["public"]["Enums"]["candidate_stage"];
          stage_changed_at?: string;
        };
        Update: {
          created_at?: string;
          full_name?: string | null;
          id?: string;
          job_id?: string;
          owner_id?: string;
          phone_e164?: string;
          phone_raw?: string;
          request_id?: string;
          source_id?: string;
          stage?: Database["public"]["Enums"]["candidate_stage"];
          stage_changed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "candidates_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
          {
            foreignKeyName: "candidates_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "hiring_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      employments: {
        Row: {
          candidate_id: string;
          contract_signed_at: string | null;
          created_at: string;
          id: string;
          left_at: string | null;
          retention_due_at: string | null;
          retention_status: Database["public"]["Enums"]["retention_status"];
          training_at: string | null;
          training_status: Database["public"]["Enums"]["training_status"];
          work_started_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          candidate_id: string;
          contract_signed_at?: string | null;
          created_at?: string;
          id?: string;
          left_at?: string | null;
          retention_due_at?: string | null;
          retention_status?: Database["public"]["Enums"]["retention_status"];
          training_at?: string | null;
          training_status?: Database["public"]["Enums"]["training_status"];
          work_started_at?: string | null;
        };
        Update: {
          candidate_id?: string;
          contract_signed_at?: string | null;
          created_at?: string;
          id?: string;
          left_at?: string | null;
          retention_due_at?: string | null;
          retention_status?: Database["public"]["Enums"]["retention_status"];
          training_at?: string | null;
          training_status?: Database["public"]["Enums"]["training_status"];
          work_started_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "employments_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: true;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "employments_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: true;
            referencedRelation: "v_candidates_safe";
            referencedColumns: ["id"];
          },
        ];
      };
      hiring_requests: {
        Row: {
          closed_at: string | null;
          created_at: string;
          created_by: string;
          department: string;
          headcount: number;
          id: string;
          job_id: string;
          notes: string | null;
          priority: Database["public"]["Enums"]["request_priority"];
          status: Database["public"]["Enums"]["request_status"];
          target_date: string | null;
        };
        ComputedFields: never;
        Insert: {
          closed_at?: string | null;
          created_at?: string;
          created_by: string;
          department: string;
          headcount: number;
          id?: string;
          job_id: string;
          notes?: string | null;
          priority?: Database["public"]["Enums"]["request_priority"];
          status?: Database["public"]["Enums"]["request_status"];
          target_date?: string | null;
        };
        Update: {
          closed_at?: string | null;
          created_at?: string;
          created_by?: string;
          department?: string;
          headcount?: number;
          id?: string;
          job_id?: string;
          notes?: string | null;
          priority?: Database["public"]["Enums"]["request_priority"];
          status?: Database["public"]["Enums"]["request_status"];
          target_date?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "hiring_requests_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "hiring_requests_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
          {
            foreignKeyName: "hiring_requests_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      interviews: {
        Row: {
          attended: boolean | null;
          candidate_id: string;
          created_at: string;
          decided_recorded_by: string | null;
          decision: Database["public"]["Enums"]["interview_decision"];
          decision_at: string | null;
          id: string;
          interviewer_type: Database["public"]["Enums"]["interviewer_type"];
          manager_name: string | null;
          scheduled_at: string;
        };
        ComputedFields: never;
        Insert: {
          attended?: boolean | null;
          candidate_id: string;
          created_at?: string;
          decided_recorded_by?: string | null;
          decision?: Database["public"]["Enums"]["interview_decision"];
          decision_at?: string | null;
          id?: string;
          interviewer_type: Database["public"]["Enums"]["interviewer_type"];
          manager_name?: string | null;
          scheduled_at: string;
        };
        Update: {
          attended?: boolean | null;
          candidate_id?: string;
          created_at?: string;
          decided_recorded_by?: string | null;
          decision?: Database["public"]["Enums"]["interview_decision"];
          decision_at?: string | null;
          id?: string;
          interviewer_type?: Database["public"]["Enums"]["interviewer_type"];
          manager_name?: string | null;
          scheduled_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "interviews_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "interviews_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "v_candidates_safe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "interviews_decided_recorded_by_fkey";
            columns: ["decided_recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "interviews_decided_recorded_by_fkey";
            columns: ["decided_recorded_by"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
        ];
      };
      job_families: {
        Row: {
          created_at: string;
          id: string;
          name_ar: string;
          name_en: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name_ar: string;
          name_en: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          name_ar?: string;
          name_en?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      jobs: {
        Row: {
          created_at: string;
          decision_track: Database["public"]["Enums"]["decision_track"];
          family_id: string;
          id: string;
          is_active: boolean;
          level: Database["public"]["Enums"]["job_level"];
          title_ar: string;
          title_en: string;
          volume_type: Database["public"]["Enums"]["volume_type"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          decision_track: Database["public"]["Enums"]["decision_track"];
          family_id: string;
          id?: string;
          is_active?: boolean;
          level: Database["public"]["Enums"]["job_level"];
          title_ar: string;
          title_en: string;
          volume_type: Database["public"]["Enums"]["volume_type"];
        };
        Update: {
          created_at?: string;
          decision_track?: Database["public"]["Enums"]["decision_track"];
          family_id?: string;
          id?: string;
          is_active?: boolean;
          level?: Database["public"]["Enums"]["job_level"];
          title_ar?: string;
          title_en?: string;
          volume_type?: Database["public"]["Enums"]["volume_type"];
        };
        Relationships: [
          {
            foreignKeyName: "jobs_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "job_families";
            referencedColumns: ["id"];
          },
        ];
      };
      login_attempts: {
        Row: {
          attempted_at: string;
          created_at: string;
          id: string;
          success: boolean;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          attempted_at?: string;
          created_at?: string;
          id?: string;
          success: boolean;
          username: string;
        };
        Update: {
          attempted_at?: string;
          created_at?: string;
          id?: string;
          success?: boolean;
          username?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          id: string;
          is_active: boolean;
          role: Database["public"]["Enums"]["user_role"];
          username: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name: string;
          id: string;
          is_active?: boolean;
          role: Database["public"]["Enums"]["user_role"];
          username: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          is_active?: boolean;
          role?: Database["public"]["Enums"]["user_role"];
          username?: string;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          created_at: string;
          id: string;
          key: string;
          updated_at: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          key: string;
          updated_at?: string;
          value: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          id?: string;
          key?: string;
          updated_at?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      sources: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name_ar: string;
          name_en: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name_ar: string;
          name_en: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name_ar?: string;
          name_en?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      v_call_logs_safe: {
        Row: {
          called_at: string;
          candidate_id: string;
          id: string;
          outcome: Database["public"]["Enums"]["call_outcome"];
          recruiter_id: string;
        };
        ComputedFields: never;
        Insert: {
          called_at?: string | null;
          candidate_id?: string | null;
          id?: string | null;
          outcome?: Database["public"]["Enums"]["call_outcome"] | null;
          recruiter_id?: string | null;
        };
        Update: {
          called_at?: string | null;
          candidate_id?: string | null;
          id?: string | null;
          outcome?: Database["public"]["Enums"]["call_outcome"] | null;
          recruiter_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "call_logs_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_logs_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "v_candidates_safe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_logs_recruiter_id_fkey";
            columns: ["recruiter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_logs_recruiter_id_fkey";
            columns: ["recruiter_id"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
        ];
      };
      v_candidates_safe: {
        Row: {
          created_at: string;
          full_name: string | null;
          id: string;
          job_id: string;
          owner_id: string;
          request_id: string;
          source_id: string;
          stage: Database["public"]["Enums"]["candidate_stage"];
          stage_changed_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          full_name?: string | null;
          id?: string | null;
          job_id?: string | null;
          owner_id?: string | null;
          request_id?: string | null;
          source_id?: string | null;
          stage?: Database["public"]["Enums"]["candidate_stage"] | null;
          stage_changed_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          full_name?: string | null;
          id?: string | null;
          job_id?: string | null;
          owner_id?: string | null;
          request_id?: string | null;
          source_id?: string | null;
          stage?: Database["public"]["Enums"]["candidate_stage"] | null;
          stage_changed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "candidates_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "v_team_leaderboard";
            referencedColumns: ["recruiter_id"];
          },
          {
            foreignKeyName: "candidates_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "hiring_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      v_recruiter_funnel: {
        Row: {
          accepted_count: number | null;
          answered_calls_count: number | null;
          calls_count: number | null;
          contracts_signed_count: number | null;
          decision_track: Database["public"]["Enums"]["decision_track"] | null;
          did_not_start_count: number | null;
          family_id: string | null;
          interviews_attended_count: number | null;
          interviews_scheduled_count: number | null;
          left_before_30d_count: number | null;
          no_show_count: number | null;
          period_date: string | null;
          recruiter_id: string | null;
          registered_count: number | null;
          rejected_count: number | null;
          retained_30d_count: number | null;
          retention_matured_count: number | null;
          sent_to_manager_count: number | null;
          speed_days_sum: number | null;
          speed_sample_count: number | null;
          training_attended_count: number | null;
          volume_type: Database["public"]["Enums"]["volume_type"] | null;
          work_started_count: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_team_leaderboard: {
        Row: {
          accepted_count: number | null;
          answered_calls_count: number | null;
          avatar_url: string | null;
          calls_count: number | null;
          contracts_signed_count: number | null;
          display_name: string;
          interviews_attended_count: number | null;
          interviews_scheduled_count: number | null;
          month_cairo: string | null;
          recruiter_id: string;
          registered_count: number | null;
          retained_30d_count: number | null;
          retention_matured_count: number | null;
          sent_to_manager_count: number | null;
          speed_days_sum: number | null;
          speed_sample_count: number | null;
          volume_type: Database["public"]["Enums"]["volume_type"] | null;
          work_started_count: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      get_my_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["user_role"];
      };
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_developer: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_recruiter: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_viewer: { Args: Record<PropertyKey, never>; Returns: boolean };
      register_candidate: {
        Args: {
          p_full_name?: string;
          p_phone_e164: string;
          p_phone_raw: string;
          p_request_id: string;
          p_source_id: string;
        };
        Returns: Json;
      };
      transition_candidate: {
        Args: {
          p_candidate_id: string;
          p_metadata?: Json;
          p_note?: string;
          p_occurred_at?: string;
          p_paper_ref?: string;
          p_to_stage: Database["public"]["Enums"]["candidate_stage"];
        };
        Returns: Json;
      };
    };
    Enums: {
      call_outcome:
        | "answered_interested"
        | "answered_not_interested"
        | "no_answer"
        | "wrong_number"
        | "call_back_later"
        | "busy";
      candidate_stage:
        | "new"
        | "contacted"
        | "interested"
        | "interview_scheduled"
        | "interview_attended"
        | "sent_to_manager"
        | "accepted"
        | "contract_signed"
        | "training_attended"
        | "working"
        | "retained_30d"
        | "not_interested"
        | "unreachable"
        | "wrong_number"
        | "no_show"
        | "rejected"
        | "did_not_start"
        | "left_before_30d";
      decision_track: "recruiter" | "manager";
      interview_decision: "pending" | "accepted" | "rejected";
      interviewer_type: "recruiter" | "dept_manager";
      job_level: "employee" | "team_lead" | "manager";
      request_priority: "low" | "normal" | "high" | "urgent";
      request_status: "open" | "closed" | "cancelled";
      retention_status: "pending" | "retained" | "left";
      training_status: "pending" | "attended" | "not_attended";
      user_role: "admin" | "viewer" | "recruiter" | "developer";
      volume_type: "bulk" | "single";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      call_outcome: [
        "answered_interested",
        "answered_not_interested",
        "no_answer",
        "wrong_number",
        "call_back_later",
        "busy",
      ],
      candidate_stage: [
        "new",
        "contacted",
        "interested",
        "interview_scheduled",
        "interview_attended",
        "sent_to_manager",
        "accepted",
        "contract_signed",
        "training_attended",
        "working",
        "retained_30d",
        "not_interested",
        "unreachable",
        "wrong_number",
        "no_show",
        "rejected",
        "did_not_start",
        "left_before_30d",
      ],
      decision_track: ["recruiter", "manager"],
      interview_decision: ["pending", "accepted", "rejected"],
      interviewer_type: ["recruiter", "dept_manager"],
      job_level: ["employee", "team_lead", "manager"],
      request_priority: ["low", "normal", "high", "urgent"],
      request_status: ["open", "closed", "cancelled"],
      retention_status: ["pending", "retained", "left"],
      training_status: ["pending", "attended", "not_attended"],
      user_role: ["admin", "viewer", "recruiter", "developer"],
      volume_type: ["bulk", "single"],
    },
  },
} as const;
