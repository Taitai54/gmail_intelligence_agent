
import { NextRequest, NextResponse } from 'next/server';
import { OAuthGmailService } from '@/lib/oauth-gmail-service';
import { cookies } from 'next/headers';

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      console.error('OAuth error:', error);
      return NextResponse.redirect(new URL('/?error=oauth_denied', request.url));
    }

    if (!code) {
      return NextResponse.redirect(new URL('/?error=no_code', request.url));
    }

    // Exchange code for tokens
    const gmailService = new OAuthGmailService();
    const result = await gmailService.authenticateWithCode(code);

    if (result.success && result.tokens && result.userProfile) {
      // Store tokens securely in cookies
      const cookieStore = cookies();
      
      // Set secure cookies with tokens
      cookieStore.set('gmail_access_token', result.tokens.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7 // 7 days
      });

      if (result.tokens.refresh_token) {
        cookieStore.set('gmail_refresh_token', result.tokens.refresh_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 30 // 30 days
        });
      }

      // Store token expiry
      if (result.tokens.expiry_date) {
        cookieStore.set('gmail_token_expiry', result.tokens.expiry_date.toString(), {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 30
        });
      }

      // Store user profile
      cookieStore.set('gmail_user_profile', JSON.stringify(result.userProfile), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7
      });

      // Redirect to main app with success
      return NextResponse.redirect(new URL('/?connected=true', request.url));
    } else {
      return NextResponse.redirect(new URL('/?error=auth_failed', request.url));
    }
  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.redirect(new URL('/?error=callback_error', request.url));
  }
}
