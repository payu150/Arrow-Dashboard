import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type UserRole = 'admin' | 'employee';

export interface User {
  id: string;
  authUserId: string;
  email: string;
  name: string;
  role: UserRole;
  employeeCode: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isLoading: boolean;
  authError: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const AUTH_REQUEST_TIMEOUT_MS = 15000;
const AUTH_USER_CACHE_KEY = 'ems.currentUser';

interface ProfileRow {
  id: string;
  user_id: string | null;
  email: string;
  name: string;
  employee_code: string;
  role: 'Admin' | 'Employee';
  status: 'Active' | 'Inactive';
}

async function withTimeout<T>(promise: Promise<T>, message: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error(message)), AUTH_REQUEST_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Unable to sign in. Please try again.';
}

function readCachedUser(): User | null {
  try {
    const raw = window.localStorage.getItem(AUTH_USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: User | null) {
  try {
    if (user) {
      window.localStorage.setItem(AUTH_USER_CACHE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(AUTH_USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage failures; Supabase remains the source of truth.
  }
}

function isInactiveAccountError(error: unknown) {
  return getErrorMessage(error).toLowerCase().includes('inactive');
}

function profileToUser(profile: ProfileRow, authUser: SupabaseUser): User {
  return {
    id: profile.id,
    authUserId: authUser.id,
    email: profile.email,
    name: profile.name,
    role: profile.role === 'Admin' ? 'admin' : 'employee',
    employeeCode: profile.employee_code,
  };
}

async function getEmailForLogin(identifier: string) {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();

  const { data, error } = await withTimeout(
    supabase.rpc('email_for_employee_code', {
      employee_code_input: trimmed,
    }),
    'Timed out while looking up that employee ID.',
  );

  if (error) throw error;
  if (!data) throw new Error('No active employee found for that employee ID.');
  return String(data).toLowerCase();
}

async function getProfileForAuthUser(authUser: SupabaseUser) {
  const { data: existingProfile, error: profileError } = await withTimeout(
    supabase
      .from('profiles')
      .select('*')
      .eq('user_id', authUser.id)
      .maybeSingle(),
    'Timed out while loading your profile.',
  );

  if (profileError) throw profileError;

  if (existingProfile) {
    const profile = existingProfile as ProfileRow;
    if (profile.status !== 'Active') {
      throw new Error('Your account is inactive. Please contact your administrator.');
    }
    return profileToUser(profile, authUser);
  }

  const metadata = authUser.user_metadata || {};
  const email = authUser.email || '';
  const name =
    typeof metadata.name === 'string' && metadata.name.trim()
      ? metadata.name.trim()
      : email.split('@')[0] || 'Employee';
  const employeeCode =
    typeof metadata.employee_code === 'string' && metadata.employee_code.trim()
      ? metadata.employee_code.trim()
      : email.split('@')[0]?.toUpperCase() || authUser.id.slice(0, 8).toUpperCase();

  const { data: createdProfile, error: createError } = await withTimeout(
    supabase
      .from('profiles')
      .insert({
        user_id: authUser.id,
        email: email.toLowerCase(),
        name,
        employee_code: employeeCode,
        role: 'Employee',
        status: 'Active',
      })
      .select('*')
      .single(),
    'Timed out while creating your profile.',
  );

  if (createError) throw createError;
  return profileToUser(createdProfile as ProfileRow, authUser);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => readCachedUser());
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      setIsLoading(true);

      let sessionResult;
      try {
        sessionResult = await withTimeout(
          supabase.auth.getSession(),
          'Timed out while restoring your session.',
        );
      } catch (err) {
        if (isMounted) {
          setAuthError(getErrorMessage(err));
          setIsLoading(false);
        }
        return;
      }

      const { data } = sessionResult;

      if (!isMounted) return;

      if (!data.session?.user) {
        setAuthError('');
        writeCachedUser(null);
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const appUser = await getProfileForAuthUser(data.session.user);
        if (isMounted) {
          setAuthError('');
          writeCachedUser(appUser);
          setUser(appUser);
        }
      } catch (err) {
        if (isMounted) {
          setAuthError(getErrorMessage(err));
          if (isInactiveAccountError(err)) {
            writeCachedUser(null);
            setUser(null);
          } else {
            const cachedUser = readCachedUser();
            if (cachedUser?.authUserId === data.session.user.id) setUser(cachedUser);
          }
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;

      if (!session?.user) {
        setAuthError('');
        writeCachedUser(null);
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const appUser = await getProfileForAuthUser(session.user);
        if (isMounted) {
          setAuthError('');
          writeCachedUser(appUser);
          setUser(appUser);
        }
      } catch (err) {
        if (isMounted) {
          setAuthError(getErrorMessage(err));
          if (isInactiveAccountError(err)) {
            writeCachedUser(null);
            setUser(null);
          } else {
            const cachedUser = readCachedUser();
            if (cachedUser?.authUserId === session.user.id) setUser(cachedUser);
          }
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);

    try {
      const loginEmail = await getEmailForLogin(email);
      const { data, error } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: loginEmail,
          password,
        }),
        'Timed out while signing in. Please check your connection and try again.',
      );

      if (error) throw error;
      if (!data.user) throw new Error('Unable to load this user account.');

      const appUser = await getProfileForAuthUser(data.user);
      setAuthError('');
      writeCachedUser(appUser);
      setUser(appUser);
      return { success: true };
    } catch (err) {
      setAuthError(getErrorMessage(err));
      writeCachedUser(null);
      setUser(null);
      return { success: false, error: getErrorMessage(err) };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setAuthError('');
    writeCachedUser(null);
    setUser(null);
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading, authError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
