export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          client_name: string
          client_phone: string
          created_at: string
          id: string
          notes: string | null
          service_id: string | null
          service_name: string | null
          status: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          appointment_date: string
          appointment_time: string
          client_name: string
          client_phone: string
          created_at?: string
          id?: string
          notes?: string | null
          service_id?: string | null
          service_name?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          client_name?: string
          client_phone?: string
          created_at?: string
          id?: string
          notes?: string | null
          service_id?: string | null
          service_name?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      blocked_slots: {
        Row: {
          block_date: string
          block_time: string | null
          created_at: string
          id: string
          reason: string | null
          tenant_id: string
        }
        Insert: {
          block_date: string
          block_time?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          tenant_id: string
        }
        Update: {
          block_date?: string
          block_time?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      gallery: {
        Row: {
          created_at: string
          id: string
          portrait: boolean
          poster_url: string | null
          sort_order: number
          tenant_id: string
          type: string
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          portrait?: boolean
          poster_url?: string | null
          sort_order?: number
          tenant_id: string
          type?: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          portrait?: boolean
          poster_url?: string | null
          sort_order?: number
          tenant_id?: string
          type?: string
          url?: string
        }
        Relationships: []
      }
      reserved_slugs: {
        Row: { slug: string }
        Insert: { slug: string }
        Update: { slug?: string }
        Relationships: []
      }
      services: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          description_long: string | null
          duration_min: number
          id: string
          name: string
          price_ars: number | null
          sort_order: number
          tenant_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          description_long?: string | null
          duration_min?: number
          id?: string
          name: string
          price_ars?: number | null
          sort_order?: number
          tenant_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          description_long?: string | null
          duration_min?: number
          id?: string
          name?: string
          price_ars?: number | null
          sort_order?: number
          tenant_id?: string
        }
        Relationships: []
      }
      tenants: {
        Row: {
          accent_hex: string
          address_line: string
          barber_name: string
          bio: string
          booking_window_days: number
          city: string
          created_at: string
          hero_position: string
          hero_poster_url: string | null
          hero_video_url: string | null
          hours: Json
          id: string
          instagram: string
          logo_url: string | null
          maps_query: string
          owner_id: string
          paid_until: string | null
          slug: string
          status: string
          studio_name: string
          tagline: string
          timezone: string
          updated_at: string
          whatsapp: string
        }
        Insert: {
          accent_hex?: string
          address_line?: string
          barber_name?: string
          bio?: string
          booking_window_days?: number
          city?: string
          created_at?: string
          hero_position?: string
          hero_poster_url?: string | null
          hero_video_url?: string | null
          hours?: Json
          id?: string
          instagram?: string
          logo_url?: string | null
          maps_query?: string
          owner_id: string
          paid_until?: string | null
          slug: string
          status?: string
          studio_name?: string
          tagline?: string
          timezone?: string
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          accent_hex?: string
          address_line?: string
          barber_name?: string
          bio?: string
          booking_window_days?: number
          city?: string
          created_at?: string
          hero_position?: string
          hero_poster_url?: string | null
          hero_video_url?: string | null
          hours?: Json
          id?: string
          instagram?: string
          logo_url?: string | null
          maps_query?: string
          owner_id?: string
          paid_until?: string | null
          slug?: string
          status?: string
          studio_name?: string
          tagline?: string
          timezone?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      _day_slots: { Args: { p_dow: number; p_hours: Json }; Returns: string[] }
      admin_delete_tenant: { Args: { p_tenant_id: string }; Returns: undefined }
      create_appointment: {
        Args: {
          p_date: string
          p_name: string
          p_phone: string
          p_service_id: string
          p_slug: string
          p_time: string
        }
        Returns: Json
      }
      current_tenant_id: { Args: Record<string, never>; Returns: string }
      get_availability: { Args: { p_date: string; p_slug: string }; Returns: Json }
      get_public_tenant: { Args: { p_slug: string }; Returns: Json }
      is_platform_admin: { Args: Record<string, never>; Returns: boolean }
      slug_available: { Args: { p_slug: string }; Returns: boolean }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
