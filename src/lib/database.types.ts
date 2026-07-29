/**
 * Hand-maintained database types matching `supabase/migrations`.
 * When the schema changes, update this file (or regenerate with
 * `npx supabase gen types typescript --local > src/lib/database.types.ts`
 * once a local stack is running) in the same commit as the migration.
 */

export type EventStatus = 'proposed' | 'confirmed' | 'cancelled' | 'undecided';
export type MemberRole = 'creator' | 'member';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          avatar_url?: string | null;
        };
        Update: {
          display_name?: string;
          avatar_url?: string | null;
        };
        Relationships: [];
      };
      groups: {
        Row: {
          id: string;
          name: string;
          emoji: string;
          invite_code: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          name: string;
          emoji?: string;
        };
        Update: {
          name?: string;
          emoji?: string;
        };
        Relationships: [];
      };
      group_members: {
        Row: {
          group_id: string;
          user_id: string;
          role: MemberRole;
          joined_at: string;
        };
        Insert: {
          group_id: string;
          user_id: string;
          role?: MemberRole;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: 'group_members_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'group_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      events: {
        Row: {
          id: string;
          group_id: string;
          title: string;
          description: string | null;
          emoji: string;
          status: EventStatus;
          voting_deadline: string | null;
          decided_option_id: string | null;
          decided_at: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          group_id: string;
          title: string;
          description?: string | null;
          emoji?: string;
          voting_deadline?: string | null;
        };
        Update: {
          status?: EventStatus;
        };
        Relationships: [
          {
            foreignKeyName: 'events_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
        ];
      };
      event_date_options: {
        Row: {
          id: string;
          event_id: string;
          start_date: string;
          end_date: string;
          position: number;
        };
        Insert: {
          event_id: string;
          start_date: string;
          end_date: string;
          position: number;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: 'event_date_options_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
        ];
      };
      votes: {
        Row: {
          option_id: string;
          user_id: string;
          value: boolean;
          comment: string | null;
          updated_at: string;
        };
        Insert: {
          option_id: string;
          value: boolean;
          comment?: string | null;
        };
        Update: {
          value?: boolean;
          comment?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'votes_option_id_fkey';
            columns: ['option_id'];
            isOneToOne: false;
            referencedRelation: 'event_date_options';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'votes_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      event_comments: {
        Row: {
          id: string;
          event_id: string;
          user_id: string;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          event_id: string;
          content: string;
        };
        Update: {
          content?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'event_comments_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'event_comments_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      push_tokens: {
        Row: {
          user_id: string;
          expo_token: string;
          platform: string;
          updated_at: string;
        };
        Insert: {
          expo_token: string;
          platform: string;
        };
        Update: {
          platform?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      join_group_by_code: {
        Args: { code: string };
        Returns: string;
      };
    };
    Enums: {
      event_status: EventStatus;
      member_role: MemberRole;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
