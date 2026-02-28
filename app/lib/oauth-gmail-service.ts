
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { Email } from './types';

export interface OAuthTokens {
  access_token: string;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  expiry_date?: number;
}

export interface UserProfile {
  emailAddress: string;
  displayName: string;
  messagesTotal?: number;
  threadsTotal?: number;
}

export class OAuthGmailService {
  private oauth2Client: OAuth2Client;
  private gmail: any;
  private isAuthenticated: boolean = false;
  private userProfile: UserProfile | null = null;
  private tokens: OAuthTokens | null = null;

  constructor() {
    // Initialize OAuth2 client with environment variables
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    // Initialize Gmail API
    this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
  }

  // Generate OAuth authorization URL
  generateAuthUrl(): string {
    const scopes = [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.modify',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile'
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent' // Force consent screen to get refresh token
    });
  }

  // Exchange authorization code for tokens
  async authenticateWithCode(code: string): Promise<{ success: boolean; userProfile?: UserProfile; tokens?: OAuthTokens }> {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      
      // Set credentials for future requests
      this.oauth2Client.setCredentials(tokens);
      this.tokens = tokens as OAuthTokens;
      
      // Get user profile information
      const profile = await this.fetchUserProfile();
      this.userProfile = profile;
      this.isAuthenticated = true;

      return {
        success: true,
        userProfile: profile,
        tokens: this.tokens
      };
    } catch (error) {
      console.error('OAuth authentication error:', error);
      throw new Error('Failed to authenticate with Google');
    }
  }

  // Set existing tokens (for restoring session)
  setTokens(tokens: OAuthTokens): void {
    this.tokens = tokens;
    this.oauth2Client.setCredentials(tokens);
    this.isAuthenticated = true;
  }

  // Refresh access token if needed
  async refreshTokenIfNeeded(): Promise<void> {
    if (!this.tokens?.refresh_token) {
      throw new Error('No refresh token available');
    }

    try {
      const { credentials } = await this.oauth2Client.refreshAccessToken();
      this.tokens = { ...this.tokens, ...credentials } as OAuthTokens;
      this.oauth2Client.setCredentials(credentials);
    } catch (error) {
      console.error('Token refresh error:', error);
      throw new Error('Failed to refresh access token');
    }
  }

  // Fetch user profile from Google
  private async fetchUserProfile(): Promise<UserProfile> {
    try {
      // Get user's Gmail profile
      const profileResponse = await this.gmail.users.getProfile({ userId: 'me' });
      const profile = profileResponse.data;

      // Get user info from Google+ API for display name
      const oauth2 = google.oauth2({ version: 'v2', auth: this.oauth2Client });
      const userInfoResponse = await oauth2.userinfo.get();
      const userInfo = userInfoResponse.data;

      return {
        emailAddress: profile.emailAddress,
        displayName: userInfo.name || profile.emailAddress.split('@')[0],
        messagesTotal: profile.messagesTotal,
        threadsTotal: profile.threadsTotal
      };
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw new Error('Failed to fetch user profile');
    }
  }

  // Check if user is authenticated
  isUserAuthenticated(): boolean {
    return this.isAuthenticated && !!this.tokens;
  }

  // Get user profile
  async getUserProfile(): Promise<UserProfile> {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    if (!this.userProfile) {
      this.userProfile = await this.fetchUserProfile();
    }

    return this.userProfile;
  }

  // Search emails using Gmail API
  async searchEmails(query: string = '', maxResults: number = 20, pageToken?: string) {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      // Refresh token if needed
      await this.refreshTokenIfNeeded();

      // Search for message IDs
      const searchResponse = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults,
        pageToken
      });

      const messages = searchResponse.data.messages || [];
      const nextPageToken = searchResponse.data.nextPageToken;

      // Fetch detailed information for each message
      const emails: Email[] = [];
      for (const message of messages) {
        try {
          const emailDetail = await this.getEmail(message.id);
          emails.push(emailDetail);
        } catch (error) {
          console.error(`Error fetching email ${message.id}:`, error);
          // Continue with other emails
        }
      }

      return {
        emails,
        nextPageToken,
        totalCount: searchResponse.data.resultSizeEstimate || emails.length
      };
    } catch (error) {
      console.error('Search error:', error);
      throw new Error('Failed to search emails');
    }
  }

  // Get specific email by ID
  async getEmail(messageId: string): Promise<Email> {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      await this.refreshTokenIfNeeded();

      const messageResponse = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });

      const message = messageResponse.data;
      return this.transformGmailToEmail(message);
    } catch (error) {
      console.error('Get email error:', error);
      throw new Error('Failed to fetch email');
    }
  }

  // Transform Gmail API message to our Email interface
  private transformGmailToEmail(gmailMessage: any): Email {
    const headers = gmailMessage.payload?.headers || [];
    
    // Extract headers
    const getHeader = (name: string) => headers.find((h: any) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
    
    const subject = getHeader('Subject') || '(No Subject)';
    const from = getHeader('From') || 'Unknown Sender';
    const to = getHeader('To') || '';
    const date = new Date(getHeader('Date') || gmailMessage.internalDate);

    // Parse sender name and email
    const senderMatch = from.match(/^(.+?)\s*<(.+?)>$/) || from.match(/^(.+)$/);
    const senderName = senderMatch ? senderMatch[1]?.replace(/"/g, '').trim() : from;
    const senderEmail = senderMatch && senderMatch[2] ? senderMatch[2] : from;

    // Extract message body
    const { snippet, body, htmlBody } = this.extractMessageBody(gmailMessage.payload);

    // Extract labels
    const labels = gmailMessage.labelIds || [];
    const labelNames = this.convertLabelIds(labels);

    // Check if message is unread
    const isRead = !labels.includes('UNREAD');
    const isImportant = labels.includes('IMPORTANT');
    const hasAttachments = this.hasAttachments(gmailMessage.payload);

    return {
      id: gmailMessage.id,
      messageId: gmailMessage.id,
      userId: this.userProfile?.emailAddress || 'user',
      threadId: gmailMessage.threadId,
      subject,
      sender: from,
      senderName,
      recipient: to,
      snippet: gmailMessage.snippet || snippet,
      body,
      htmlBody,
      date,
      hasAttachments,
      attachments: hasAttachments ? this.extractAttachments(gmailMessage.payload) : null,
      labels: labelNames,
      isRead,
      isImportant,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  // Extract message body from Gmail payload
  private extractMessageBody(payload: any): { snippet: string; body: string; htmlBody?: string } {
    let body = '';
    let htmlBody = '';

    const extractFromPart = (part: any): void => {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        body = Buffer.from(part.body.data, 'base64').toString('utf-8');
      } else if (part.mimeType === 'text/html' && part.body?.data) {
        htmlBody = Buffer.from(part.body.data, 'base64').toString('utf-8');
      } else if (part.parts) {
        part.parts.forEach(extractFromPart);
      }
    };

    if (payload.parts) {
      payload.parts.forEach(extractFromPart);
    } else if (payload.body?.data) {
      if (payload.mimeType === 'text/plain') {
        body = Buffer.from(payload.body.data, 'base64').toString('utf-8');
      } else if (payload.mimeType === 'text/html') {
        htmlBody = Buffer.from(payload.body.data, 'base64').toString('utf-8');
      }
    }

    return {
      snippet: body.substring(0, 150),
      body: body || htmlBody.replace(/<[^>]*>/g, ''), // Strip HTML if no plain text
      htmlBody: htmlBody || undefined
    };
  }

  // Check if message has attachments
  private hasAttachments(payload: any): boolean {
    if (payload.parts) {
      return payload.parts.some((part: any) => 
        part.filename && part.filename.length > 0
      );
    }
    return false;
  }

  // Extract attachment information
  private extractAttachments(payload: any): any[] {
    const attachments: any[] = [];

    const extractFromPart = (part: any): void => {
      if (part.filename && part.filename.length > 0) {
        attachments.push({
          filename: part.filename,
          mimeType: part.mimeType,
          size: part.body?.size || 0,
          attachmentId: part.body?.attachmentId
        });
      } else if (part.parts) {
        part.parts.forEach(extractFromPart);
      }
    };

    if (payload.parts) {
      payload.parts.forEach(extractFromPart);
    }

    return attachments;
  }

  // Convert Gmail label IDs to readable names
  private convertLabelIds(labelIds: string[]): string[] {
    const labelMap: { [key: string]: string } = {
      'INBOX': 'Inbox',
      'SENT': 'Sent',
      'DRAFT': 'Draft',
      'SPAM': 'Spam',
      'TRASH': 'Trash',
      'UNREAD': 'Unread',
      'STARRED': 'Starred',
      'IMPORTANT': 'Important',
      'CATEGORY_PERSONAL': 'Personal',
      'CATEGORY_SOCIAL': 'Social',
      'CATEGORY_PROMOTIONS': 'Promotions',
      'CATEGORY_UPDATES': 'Updates',
      'CATEGORY_FORUMS': 'Forums'
    };

    return labelIds.map(id => labelMap[id] || id).filter(label => label !== 'Unread');
  }

  // Disconnect and revoke tokens
  async disconnect(): Promise<void> {
    try {
      if (this.tokens?.access_token) {
        await this.oauth2Client.revokeToken(this.tokens.access_token);
      }
    } catch (error) {
      console.error('Error revoking token:', error);
    } finally {
      this.isAuthenticated = false;
      this.userProfile = null;
      this.tokens = null;
      this.oauth2Client.setCredentials({});
    }
  }

  // Get current tokens
  getTokens(): OAuthTokens | null {
    return this.tokens;
  }
}
