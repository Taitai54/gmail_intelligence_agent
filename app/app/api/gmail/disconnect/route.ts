
import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/session-manager';

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    // Get authenticated Gmail service
    const gmailService = SessionManager.getAuthenticatedGmailService();
    
    if (gmailService) {
      // Disconnect and revoke tokens
      await gmailService.disconnect();
    }
    
    // Clear OAuth cookies
    SessionManager.clearOAuthCookies();
    
    return NextResponse.json({
      success: true,
      message: 'Disconnected from Gmail'
    });
  } catch (error) {
    console.error('Error during disconnect:', error);
    return NextResponse.json(
      { error: 'Failed to disconnect from Gmail' },
      { status: 500 }
    );
  }
}
