
import { NextRequest, NextResponse } from 'next/server';
import { OAuthGmailService } from '@/lib/oauth-gmail-service';

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // Get environment variables
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET ? '***REDACTED***' : 'NOT SET';
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;
    
    // Debug: Show available environment variables (without sensitive values)
    const availableEnvVars = Object.keys(process.env).filter(key => 
      key.startsWith('GOOGLE_') || 
      key.startsWith('NEXTAUTH_') || 
      key === 'NODE_ENV' || 
      key === 'DATABASE_URL' ||
      key === 'ABACUSAI_API_KEY'
    ).reduce((acc, key) => {
      acc[key] = key.includes('SECRET') || key.includes('DATABASE_URL') || key.includes('API_KEY') 
        ? '***REDACTED***' 
        : process.env[key] || 'NOT SET';
      return acc;
    }, {} as Record<string, string>);
    
    // Generate OAuth URL and parse it
    const gmailService = new OAuthGmailService();
    const authUrl = gmailService.generateAuthUrl();
    const url = new URL(authUrl);
    
    const debugInfo = {
      environment: {
        GOOGLE_CLIENT_ID: clientId,
        GOOGLE_CLIENT_SECRET: clientSecret,
        GOOGLE_REDIRECT_URI: redirectUri,
        NODE_ENV: process.env.NODE_ENV
      },
      availableEnvironmentVariables: availableEnvVars,
      oauthParameters: {
        authUrl: authUrl,
        parsedParameters: {
          client_id: url.searchParams.get('client_id'),
          redirect_uri: url.searchParams.get('redirect_uri'),
          scope: url.searchParams.get('scope'),
          response_type: url.searchParams.get('response_type'),
          access_type: url.searchParams.get('access_type'),
          prompt: url.searchParams.get('prompt')
        }
      },
      verification: {
        clientIdMatches: clientId === url.searchParams.get('client_id'),
        redirectUriMatches: redirectUri === url.searchParams.get('redirect_uri'),
        expectedRedirectUri: redirectUri,
        actualRedirectUri: url.searchParams.get('redirect_uri')
      },
      instructions: {
        message: "Compare the 'expectedRedirectUri' above with your Google Cloud Console configuration",
        steps: [
          "1. Go to Google Cloud Console (console.cloud.google.com)",
          "2. Select your project",
          "3. Go to APIs & Services > Credentials",
          "4. Click on your OAuth 2.0 Client ID",
          "5. Check that the 'Authorized redirect URIs' section contains EXACTLY:",
          `   ${redirectUri}`,
          "6. Make sure there are no extra spaces, trailing slashes, or typos",
          "7. Save any changes and wait a few minutes for them to propagate"
        ]
      }
    };
    
    return NextResponse.json(debugInfo, { status: 200 });
  } catch (error) {
    console.error('Debug OAuth error:', error);
    return NextResponse.json(
      { error: 'Failed to generate debug information', details: error },
      { status: 500 }
    );
  }
}
