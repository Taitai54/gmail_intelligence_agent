
import { cookies } from 'next/headers';
import { OAuthGmailService, OAuthTokens, UserProfile } from './oauth-gmail-service';

export class SessionManager {
  // Get OAuth tokens from cookies
  static getTokensFromCookies(): OAuthTokens | null {
    try {
      const cookieStore = cookies();
      
      const accessToken = cookieStore.get('gmail_access_token')?.value;
      const refreshToken = cookieStore.get('gmail_refresh_token')?.value;
      const tokenExpiry = cookieStore.get('gmail_token_expiry')?.value;

      if (!accessToken) {
        return null;
      }

      return {
        access_token: accessToken,
        refresh_token: refreshToken,
        expiry_date: tokenExpiry ? parseInt(tokenExpiry) : undefined
      };
    } catch (error) {
      console.error('Error getting tokens from cookies:', error);
      return null;
    }
  }

  // Get user profile from cookies
  static getUserProfileFromCookies(): UserProfile | null {
    try {
      const cookieStore = cookies();
      const profileData = cookieStore.get('gmail_user_profile')?.value;

      if (!profileData) {
        return null;
      }

      return JSON.parse(profileData);
    } catch (error) {
      console.error('Error getting user profile from cookies:', error);
      return null;
    }
  }

  // Check if user is authenticated
  static isAuthenticated(): boolean {
    const tokens = this.getTokensFromCookies();
    return tokens !== null && !!tokens.access_token;
  }

  // Get authenticated Gmail service instance
  static getAuthenticatedGmailService(): OAuthGmailService | null {
    try {
      const tokens = this.getTokensFromCookies();
      
      if (!tokens) {
        return null;
      }

      const gmailService = new OAuthGmailService();
      gmailService.setTokens(tokens);
      
      return gmailService;
    } catch (error) {
      console.error('Error creating authenticated Gmail service:', error);
      return null;
    }
  }

  // Clear all OAuth cookies
  static clearOAuthCookies(): void {
    try {
      const cookieStore = cookies();
      
      cookieStore.delete('gmail_access_token');
      cookieStore.delete('gmail_refresh_token');
      cookieStore.delete('gmail_token_expiry');
      cookieStore.delete('gmail_user_profile');
    } catch (error) {
      console.error('Error clearing OAuth cookies:', error);
    }
  }

  // Update tokens in cookies (after refresh)
  static updateTokensInCookies(tokens: OAuthTokens): void {
    try {
      const cookieStore = cookies();

      if (tokens.access_token) {
        cookieStore.set('gmail_access_token', tokens.access_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 7
        });
      }

      if (tokens.refresh_token) {
        cookieStore.set('gmail_refresh_token', tokens.refresh_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 30
        });
      }

      if (tokens.expiry_date) {
        cookieStore.set('gmail_token_expiry', tokens.expiry_date.toString(), {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 30
        });
      }
    } catch (error) {
      console.error('Error updating tokens in cookies:', error);
    }
  }
}
