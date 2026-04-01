import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { buildFacebookAppUrl, buildFacebookRedirectUri } from '@/lib/facebook';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const appId = process.env.FACEBOOK_APP_ID?.trim();
  const redirectUri = buildFacebookRedirectUri(req);

  if (!appId) {
    return NextResponse.redirect(
      buildFacebookAppUrl('/', req, {
        fb_error: 'config_missing',
        fb_error_detail: 'Thieu FACEBOOK_APP_ID tren server.',
      })
    );
  }

  const state = crypto.randomBytes(16).toString('hex');

  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    scope: 'pages_manage_posts,pages_show_list,pages_read_engagement',
    response_type: 'code',
    state,
  });

  const cookieStore = await cookies();
  cookieStore.set('fb_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600,
    path: '/',
  });

  return NextResponse.redirect(
    `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`
  );
}
