
import { NextRequest, NextResponse } from 'next/server';
import { OAuthGmailService } from '@/lib/oauth-gmail-service';
import { SessionManager } from '@/lib/session-manager';

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // Check if user is already authenticated
    if (SessionManager.isAuthenticated()) {
      const userProfile = SessionManager.getUserProfileFromCookies();
      if (userProfile) {
        return NextResponse.json({ 
          success: true,
          userProfile,
          isAuthenticated: true
        });
      }
    }

    // Generate OAuth authorization URL
    const gmailService = new OAuthGmailService();
    const authUrl = gmailService.generateAuthUrl();
    
    return NextResponse.json({ 
      success: true,
      authUrl,
      isAuthenticated: false,
      message: 'Redirect to Google OAuth for authentication'
    });
  } catch (error) {
    console.error('Error during authentication:', error);
    return NextResponse.json(
      { error: 'Failed to initialize Gmail authentication' },
      { status: 500 }
    );
  }
}
