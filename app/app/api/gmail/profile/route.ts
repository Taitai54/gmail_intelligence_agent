
import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/session-manager';

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // Check if user is authenticated
    if (!SessionManager.isAuthenticated()) {
      return NextResponse.json(
        { error: 'Not authenticated with Gmail' },
        { status: 401 }
      );
    }

    // Get authenticated Gmail service
    const gmailService = SessionManager.getAuthenticatedGmailService();
    
    if (!gmailService) {
      return NextResponse.json(
        { error: 'Failed to get authenticated Gmail service' },
        { status: 401 }
      );
    }

    const userProfile = await gmailService.getUserProfile();
    
    return NextResponse.json({
      success: true,
      userProfile
    });
  } catch (error) {
    console.error('Error getting profile:', error);
    return NextResponse.json(
      { error: 'Failed to get Gmail profile' },
      { status: 500 }
    );
  }
}
