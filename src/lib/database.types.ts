// Tipos generados desde Supabase (tablas de la Fase 1).
// Si cambian las tablas, Claude los vuelve a generar.

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      customers: {
        Row: {
          created_at: string;
          created_by: string | null;
          email: string | null;
          id: string;
          name: string;
          whatsapp: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          email?: string | null;
          id?: string;
          name: string;
          whatsapp: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          email?: string | null;
          id?: string;
          name?: string;
          whatsapp?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customers_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          active: boolean;
          created_at: string;
          email: string;
          id: string;
          name: string;
          role: string;
        };
        Insert: {
          active?: boolean;
          created_at?: string;
          email: string;
          id: string;
          name?: string;
          role?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          email?: string;
          id?: string;
          name?: string;
          role?: string;
        };
        Relationships: [];
      };
      photos: {
        Row: {
          created_at: string;
          id: string;
          storage_path: string;
          taken_by: string | null;
          vehicle_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          storage_path: string;
          taken_by?: string | null;
          vehicle_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          storage_path?: string;
          taken_by?: string | null;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "photos_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "photos_taken_by_fkey";
            columns: ["taken_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      annotations: {
        Row: {
          author_id: string | null;
          created_at: string;
          id: string;
          photo_id: string;
          text: string;
          x_pct: number;
          y_pct: number;
        };
        Insert: {
          author_id?: string | null;
          created_at?: string;
          id?: string;
          photo_id: string;
          text: string;
          x_pct: number;
          y_pct: number;
        };
        Update: {
          author_id?: string | null;
          created_at?: string;
          id?: string;
          photo_id?: string;
          text?: string;
          x_pct?: number;
          y_pct?: number;
        };
        Relationships: [
          {
            foreignKeyName: "annotations_photo_id_fkey";
            columns: ["photo_id"];
            isOneToOne: false;
            referencedRelation: "photos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "annotations_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      activity_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          detail: string;
          id: string;
          target_id: string | null;
          target_type: string;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          detail?: string;
          id?: string;
          target_id?: string | null;
          target_type: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          detail?: string;
          id?: string;
          target_id?: string | null;
          target_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicle_events: {
        Row: {
          actor_id: string | null;
          created_at: string;
          id: string;
          note: string;
          status: string;
          vehicle_id: string;
        };
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          note?: string;
          status: string;
          vehicle_id: string;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          note?: string;
          status?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicle_events_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workers: {
        Row: { id: string; name: string; trade: "tecnico" | "lavador"; active: boolean; created_at: string };
        Insert: { id?: string; name: string; trade: "tecnico" | "lavador"; active?: boolean; created_at?: string };
        Update: { id?: string; name?: string; trade?: "tecnico" | "lavador"; active?: boolean; created_at?: string };
        Relationships: [];
      };
      vehicle_signatures: {
        Row: {
          id: string; vehicle_id: string; kind: "recepcion" | "entrega"; signer_name: string; image: string;
          signed_by: string | null; created_at: string;
        };
        Insert: {
          id?: string; vehicle_id: string; kind: "recepcion" | "entrega"; signer_name: string; image: string;
          signed_by?: string | null; created_at?: string;
        };
        Update: {
          id?: string; vehicle_id?: string; kind?: "recepcion" | "entrega"; signer_name?: string; image?: string;
          signed_by?: string | null; created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "vehicle_signatures_signed_by_fkey"; columns: ["signed_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "vehicle_signatures_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] },
        ];
      };
      wash_combos: {
        Row: { id: string; name: string; description: string; price: number; active: boolean; sort: number; created_at: string };
        Insert: { id?: string; name: string; description?: string; price: number; active?: boolean; sort?: number; created_at?: string };
        Update: { id?: string; name?: string; description?: string; price?: number; active?: boolean; sort?: number; created_at?: string };
        Relationships: [];
      };
      wash_orders: {
        Row: {
          id: string; placa: string; customer_name: string; whatsapp: string; combo_id: string | null;
          combo_name: string; price: number; status: "en_espera" | "lavando" | "listo" | "entregado";
          note: string; created_by: string | null; created_at: string; washer_id: string | null;
        };
        Insert: {
          id?: string; placa: string; customer_name?: string; whatsapp?: string; combo_id?: string | null;
          combo_name: string; price: number; status?: "en_espera" | "lavando" | "listo" | "entregado";
          note?: string; created_by?: string | null; created_at?: string; washer_id?: string | null;
        };
        Update: {
          id?: string; placa?: string; customer_name?: string; whatsapp?: string; combo_id?: string | null;
          combo_name?: string; price?: number; status?: "en_espera" | "lavando" | "listo" | "entregado";
          note?: string; created_by?: string | null; created_at?: string; washer_id?: string | null;
        };
        Relationships: [
          { foreignKeyName: "wash_orders_washer_id_fkey"; columns: ["washer_id"]; isOneToOne: false; referencedRelation: "workers"; referencedColumns: ["id"] },
          { foreignKeyName: "wash_orders_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      service_items: {
        Row: {
          approval: "pendiente" | "aprobado" | "rechazado";
          component: string;
          created_at: string;
          created_by: string | null;
          done: boolean;
          done_at: string | null;
          id: string;
          note: string;
          responded_at: string | null;
          service: string;
          service_label: string;
          technician_id: string | null;
          vehicle_id: string;
        };
        Insert: {
          component: string;
          created_at?: string;
          created_by?: string | null;
          done?: boolean;
          done_at?: string | null;
          id?: string;
          note?: string;
          service: string;
          service_label: string;
          technician_id?: string | null;
          vehicle_id: string;
        };
        Update: {
          component?: string;
          created_at?: string;
          created_by?: string | null;
          done?: boolean;
          done_at?: string | null;
          id?: string;
          note?: string;
          service?: string;
          service_label?: string;
          technician_id?: string | null;
          vehicle_id?: string;
        };
        Relationships: [
          { foreignKeyName: "service_items_technician_id_fkey"; columns: ["technician_id"]; isOneToOne: false; referencedRelation: "workers"; referencedColumns: ["id"] },
          {
            foreignKeyName: "service_items_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_items_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicles: {
        Row: {
          body_type: string;
          brand: string;
          created_at: string;
          created_by: string | null;
          customer_id: string | null;
          id: string;
          mileage: number | null;
          model: string;
          placa: string;
          public_id: string;
          received_at: string;
          status: string;
          updated_at: string;
          year: number | null;
        };
        Insert: {
          body_type?: string;
          brand?: string;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          id?: string;
          mileage?: number | null;
          model?: string;
          placa: string;
          public_id?: string;
          received_at?: string;
          status?: string;
          updated_at?: string;
          year?: number | null;
        };
        Update: {
          body_type?: string;
          brand?: string;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          id?: string;
          mileage?: number | null;
          model?: string;
          placa?: string;
          public_id?: string;
          received_at?: string;
          status?: string;
          updated_at?: string;
          year?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "vehicles_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicles_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      create_reception: {
        Args: {
          p_placa: string;
          p_brand: string;
          p_model: string;
          p_year: number | null;
          p_mileage: number | null;
          p_body_type: string;
          p_customer_name: string;
          p_customer_whatsapp: string;
          p_customer_email: string;
          p_items?: { component: string; service: string; label: string; note: string }[];
        };
        Returns: string;
      };
      receive_again: {
        Args: { p_vehicle_id: string; p_mileage: number | null };
        Returns: string;
      };
      change_status: {
        Args: { p_vehicle_id: string; p_status: string; p_note?: string };
        Returns: undefined;
      };
      get_tracking: {
        Args: { p_public_id: string };
        Returns: unknown;
      };
      respond_services: {
        Args: { p_public_id: string; p_responses: { id: string; approval: "aprobado" | "rechazado" }[] };
        Returns: { aprobados: number; rechazados: number; pendientes: number; cambiados: number };
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
