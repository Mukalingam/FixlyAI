export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "owner" | "admin" | "manager" | "agent" | "viewer";
export type TicketStatus = "open" | "pending" | "resolved" | "closed";
export type TicketPriority = "p1" | "p2" | "p3" | "p4";
export type IntegrationProvider = "freshdesk" | "zendesk" | "jira" | "servicenow";
export type IntegrationStatus = "connected" | "disconnected" | "error" | "syncing";

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          industry: string | null;
          size: string | null;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          industry?: string | null;
          size?: string | null;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          industry?: string | null;
          size?: string | null;
          settings?: Json;
          updated_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          full_name: string;
          avatar_url: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          organization_id: string;
          email: string;
          full_name: string;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          organization_id?: string;
          email?: string;
          full_name?: string;
          avatar_url?: string | null;
          role?: UserRole;
          updated_at?: string;
        };
      };
      integrations: {
        Row: {
          id: string;
          organization_id: string;
          provider: IntegrationProvider;
          name: string;
          config: Json;
          status: IntegrationStatus;
          last_sync_at: string | null;
          error_message: string | null;
          tickets_synced: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          provider: IntegrationProvider;
          name: string;
          config?: Json;
          status?: IntegrationStatus;
          last_sync_at?: string | null;
          error_message?: string | null;
          tickets_synced?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          provider?: IntegrationProvider;
          name?: string;
          config?: Json;
          status?: IntegrationStatus;
          last_sync_at?: string | null;
          error_message?: string | null;
          tickets_synced?: number;
          updated_at?: string;
        };
      };
      tickets: {
        Row: {
          id: string;
          organization_id: string;
          integration_id: string;
          external_id: string;
          subject: string;
          description: string | null;
          status: TicketStatus;
          priority: TicketPriority;
          category: string | null;
          subcategory: string | null;
          ai_confidence: number | null;
          ai_classification: Json | null;
          requester_email: string;
          requester_name: string | null;
          assigned_agent: string | null;
          assigned_group: string | null;
          source: string;
          custom_fields: Json;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          integration_id: string;
          external_id: string;
          subject: string;
          description?: string | null;
          status?: TicketStatus;
          priority?: TicketPriority;
          category?: string | null;
          subcategory?: string | null;
          ai_confidence?: number | null;
          ai_classification?: Json | null;
          requester_email: string;
          requester_name?: string | null;
          assigned_agent?: string | null;
          assigned_group?: string | null;
          source: string;
          custom_fields?: Json;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          subject?: string;
          description?: string | null;
          status?: TicketStatus;
          priority?: TicketPriority;
          category?: string | null;
          subcategory?: string | null;
          ai_confidence?: number | null;
          ai_classification?: Json | null;
          assigned_agent?: string | null;
          assigned_group?: string | null;
          custom_fields?: Json;
          resolved_at?: string | null;
          updated_at?: string;
        };
      };
      chat_conversations: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          title: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          title?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          updated_at?: string;
        };
      };
      chat_messages: {
        Row: {
          id: string;
          conversation_id: string;
          role: "user" | "assistant";
          content: string;
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          role: "user" | "assistant";
          content: string;
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          content?: string;
          metadata?: Json | null;
        };
      };
      kb_articles: {
        Row: {
          id: string;
          organization_id: string;
          title: string;
          content: string;
          category: string | null;
          tags: string[];
          status: "draft" | "published" | "archived";
          source_ticket_ids: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          title: string;
          content: string;
          category?: string | null;
          tags?: string[];
          status?: "draft" | "published" | "archived";
          source_ticket_ids?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          content?: string;
          category?: string | null;
          tags?: string[];
          status?: "draft" | "published" | "archived";
          updated_at?: string;
        };
      };
      activity_log: {
        Row: {
          id: string;
          organization_id: string;
          ticket_id: string | null;
          action: string;
          description: string;
          actor: string;
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          ticket_id?: string | null;
          action: string;
          description: string;
          actor: string;
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {};
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}
