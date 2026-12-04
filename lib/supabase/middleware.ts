import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

type CookieOptions = Record<string, any>;

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // In demo / preview mode without live Supabase envs, check local demo session cookie
  const hasSupabaseUrl = Boolean(supabaseUrl && !supabaseUrl.includes('placeholder'));
  const isDemo = !hasSupabaseUrl && process.env.NODE_ENV !== 'production';
  const demoRole = request.cookies.get('nrr_demo_role')?.value;

  const pathname = request.nextUrl.pathname;
  const isPublicRoute =
    pathname.startsWith('/apply') ||
    pathname.startsWith('/track') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/auth/reset-password') ||
    pathname.startsWith('/api/public') ||
    pathname === '/';

  if (isDemo) {
    if (!isPublicRoute && !demoRole) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('redirectTo', pathname);
      return NextResponse.redirect(url);
    }
    // Restrict /settings to admin
    if (pathname.startsWith('/settings') && demoRole !== 'admin') {
      const url = request.nextUrl.clone();
      url.pathname = '/dashboard';
      return NextResponse.redirect(url);
    }
    return response;
  }

  if (!hasSupabaseUrl || !supabaseAnonKey || supabaseAnonKey.includes('placeholder')) {
    if (!isPublicRoute) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('redirectTo', pathname);
      return NextResponse.redirect(url);
    }
    return response;
  }

  // Supabase Auth session refresh
  const supabase = createServerClient(supabaseUrl!, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return request.cookies.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        request.cookies.set({ name, value, ...options });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        response.cookies.set({ name, value, ...options });
      },
      remove(name: string, options: CookieOptions) {
        request.cookies.set({ name, value: '', ...options });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        response.cookies.set({ name, value: '', ...options });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(url);
  }

  if (user && (pathname === '/login' || !isPublicRoute)) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const hasStaffRole =
      profile && ['admin', 'recruiter', 'panel_member', 'viewer'].includes(profile.role);

    if (pathname === '/login' && hasStaffRole) {
      const url = request.nextUrl.clone();
      url.pathname = '/dashboard';
      return NextResponse.redirect(url);
    }

    if (!isPublicRoute && !hasStaffRole) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('error', 'staff_profile_required');
      return NextResponse.redirect(url);
    }

    if (pathname.startsWith('/settings') && profile?.role !== 'admin') {
      const url = request.nextUrl.clone();
      url.pathname = '/dashboard';
      return NextResponse.redirect(url);
    }
  }

  return response;
}
