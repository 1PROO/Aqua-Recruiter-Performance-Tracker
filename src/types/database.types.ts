export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      job_families: {
        Row: {
          created_at: string;
          id: string;
          name_ar: string;
          name_en: string;
          sort_order: number;
        };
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
          value: Json;
        };
        Insert: {
          created_at?: string;
          id?: string;
          key: string;
          updated_at?: string;
          value: Json;
        };
        Update: {
          created_at?: string;
          id?: string;
          key?: string;
          updated_at?: string;
          value?: Json;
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
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      decision_track: "recruiter" | "manager";
      job_level: "employee" | "team_lead" | "manager";
      user_role: "admin" | "viewer" | "recruiter";
      volume_type: "bulk" | "single";
    };
    CompositeTypes: Record<string, never>;
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];

export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];

export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
