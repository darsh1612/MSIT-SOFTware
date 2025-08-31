export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      dispatch_entries: {
        Row: {
          created_at: string;
          dispatch_id: string;
          entered_by: string;
          entry_date: string;
          final_quantity: number;
          mi_id: string | null;
          product_id: string;
          received_quantity: number;
          smt_id: string | null;
          updated_at: string;
        }
        Insert: {
          created_at?: string;
          dispatch_id?: string;
          entered_by: string;
          entry_date: string;
          final_quantity: number;
          mi_id?: string | null;
          product_id: string;
          received_quantity: number;
          smt_id?: string | null;
          updated_at?: string;
        }
        Update: {
          created_at?: string;
          dispatch_id?: string;
          entered_by?: string;
          entry_date?: string;
          final_quantity?: number;
          mi_id?: string | null;
          product_id?: string;
          received_quantity?: number;
          smt_id?: string | null;
          updated_at?: string;
        }
        Relationships: [
          {
            foreignKeyName: "dispatch_entries_entered_by_fkey";
            columns: ["entered_by"];
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "dispatch_entries_mi_id_fkey";
            columns: ["mi_id"];
            referencedRelation: "mi_entries";
            referencedColumns: ["mi_id"];
          },
          {
            foreignKeyName: "dispatch_entries_product_id_fkey";
            columns: ["product_id"];
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_smt_id";
            columns: ["smt_id"];
            referencedRelation: "smt_entries";
            referencedColumns: ["smt_id"];
          }
        ];
      }
      mi_entries: {
        Row: {
          created_at: string;
          entered_by: string;
          entry_date: string;
          line_id: string;
          mi_id: string;
          product_id: string;
          received_quantity: number;
          sent_quantity: number | null;
          smt_id: string;
          updated_at: string;
        }
        Insert: {
          created_at?: string;
          entered_by: string;
          entry_date: string;
          line_id: string;
          mi_id?: string;
          product_id: string;
          received_quantity: number;
          sent_quantity?: number | null;
          smt_id: string;
          updated_at?: string;
        }
        Update: {
          created_at?: string;
          entered_by?: string;
          entry_date?: string;
          line_id?: string;
          mi_id?: string;
          product_id?: string;
          received_quantity?: number;
          sent_quantity?: number | null;
          smt_id?: string;
          updated_at?: string;
        }
        Relationships: [
          {
            foreignKeyName: "mi_entries_entered_by_fkey";
            columns: ["entered_by"];
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mi_entries_line_id_fkey";
            columns: ["line_id"];
            referencedRelation: "production_lines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mi_entries_product_id_fkey";
            columns: ["product_id"];
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mi_entries_smt_id_fkey";
            columns: ["smt_id"];
            referencedRelation: "smt_entries";
            referencedColumns: ["smt_id"];
          }
        ];
      }
      smt_entries: {
        Row: {
          created_at: string;
          destination_stage: string | null;
          entered_by: string;
          entry_date: string;
          line_id: string;
          product_id: string;
          sent_quantity: number;
          smt_id: string;
          updated_at: string;
        }
        Insert: {
          created_at?: string;
          destination_stage?: string | null;
          entered_by: string;
          entry_date: string;
          line_id: string;
          product_id: string;
          sent_quantity: number;
          smt_id?: string;
          updated_at?: string;
        }
        Update: {
          created_at?: string;
          destination_stage?: string | null;
          entered_by?: string;
          entry_date?: string;
          line_id?: string;
          product_id?: string;
          sent_quantity?: number;
          smt_id?: string;
          updated_at?: string;
        }
        Relationships: [
          {
            foreignKeyName: "smt_entries_entered_by_fkey";
            columns: ["entered_by"];
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "smt_entries_line_id_fkey";
            columns: ["line_id"];
            referencedRelation: "production_lines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "smt_entries_product_id_fkey";
            columns: ["product_id"];
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
