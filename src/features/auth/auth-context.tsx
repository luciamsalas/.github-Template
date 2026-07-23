import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import { supabase } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  /** True until the persisted session (if any) has been restored. */
  loading: boolean;
}

const AuthContext = createContext<AuthState>({ session: null, loading: true });

/**
 * Magic links land back in the app as a deep link carrying either token
 * fragments (implicit flow) or a `code` query param (PKCE). Turn either
 * into a Supabase session.
 */
export async function createSessionFromUrl(url: string): Promise<void> {
  const parsed = Linking.parse(url);
  const fragment = url.includes('#') ? url.slice(url.indexOf('#') + 1) : '';
  const fragmentParams = new URLSearchParams(fragment);

  const accessToken = fragmentParams.get('access_token');
  const refreshToken = fragmentParams.get('refresh_token');
  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) throw error;
    return;
  }

  const code = typeof parsed.queryParams?.code === 'string' ? parsed.queryParams.code : null;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const url = Linking.useURL();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (url && (url.includes('access_token') || url.includes('code='))) {
      createSessionFromUrl(url).catch((error) => {
        console.warn('Failed to create session from URL', error);
      });
    }
  }, [url]);

  return <AuthContext.Provider value={{ session, loading }}>{children}</AuthContext.Provider>;
}

export function useSession() {
  return useContext(AuthContext);
}

/** The signed-in user's id. Only call inside the authenticated route group. */
export function useUserId(): string {
  const { session } = useSession();
  if (!session) throw new Error('useUserId must be used inside an authenticated screen');
  return session.user.id;
}
