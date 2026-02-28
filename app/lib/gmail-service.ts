
import { gmail_v1 } from 'googleapis';
import { createGmailClient, refreshAccessToken } from './gmail-config';
import { Email } from './types';

export class GmailService {
  private gmail: gmail_v1.Gmail;
  private accessToken: string;
  private refreshToken?: string;

  constructor(accessToken: string, refreshToken?: string) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.gmail = createGmailClient(accessToken, refreshToken);
  }

  // Get user profile information
  async getUserProfile() {
    try {
      const response = await this.gmail.users.getProfile({ userId: 'me' });
      return {
        emailAddress: response.data.emailAddress,
        messagesTotal: response.data.messagesTotal,
        threadsTotal: response.data.threadsTotal
      };
    } catch (error) {
      console.error('Error getting user profile:', error);
      throw error;
    }
  }

  // Search emails with query and filters
  async searchEmails(query: string = '', maxResults: number = 20, pageToken?: string) {
    try {
      // Build Gmail search query
      let searchQuery = '';
      if (query.trim()) {
        searchQuery = query;
      }

      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: searchQuery,
        maxResults,
        pageToken
      });

      const messages = response.data.messages || [];
      const nextPageToken = response.data.nextPageToken;

      // Get detailed information for each message
      const emails = await Promise.all(
        messages.map(async (message) => {
          try {
            const detail = await this.gmail.users.messages.get({
              userId: 'me',
              id: message.id!,
              format: 'full'
            });
            return this.parseGmailMessage(detail.data);
          } catch (error) {
            console.error(`Error fetching message ${message.id}:`, error);
            return null;
          }
        })
      );

      return {
        emails: emails.filter(email => email !== null) as Email[],
        nextPageToken,
        totalCount: response.data.resultSizeEstimate || 0
      };
    } catch (error) {
      console.error('Error searching emails:', error);
      throw error;
    }
  }

  // Get specific email by ID
  async getEmail(messageId: string) {
    try {
      const response = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });
      return this.parseGmailMessage(response.data);
    } catch (error) {
      console.error('Error getting email:', error);
      throw error;
    }
  }

  // Parse Gmail message to our Email format
  private parseGmailMessage(message: gmail_v1.Schema$Message): Email {
    const headers = message.payload?.headers || [];
    const getHeader = (name: string) => headers.find(h => h.name?.toLowerCase() === name.toLowerCase())?.value || '';

    // Extract body content
    let body = '';
    let htmlBody = '';
    
    const extractBody = (payload: any): void => {
      if (payload.body?.data) {
        const content = Buffer.from(payload.body.data, 'base64').toString('utf-8');
        if (payload.mimeType === 'text/plain') {
          body = content;
        } else if (payload.mimeType === 'text/html') {
          htmlBody = content;
        }
      }
      
      if (payload.parts) {
        payload.parts.forEach(extractBody);
      }
    };

    if (message.payload) {
      extractBody(message.payload);
    }

    // Extract attachments
    const attachments: any[] = [];
    const extractAttachments = (payload: any): void => {
      if (payload.filename && payload.body?.attachmentId) {
        attachments.push({
          name: payload.filename,
          size: payload.body.size ? `${Math.round(payload.body.size / 1024)}KB` : 'Unknown',
          attachmentId: payload.body.attachmentId
        });
      }
      
      if (payload.parts) {
        payload.parts.forEach(extractAttachments);
      }
    };

    if (message.payload) {
      extractAttachments(message.payload);
    }

    // Extract labels
    const labels = message.labelIds || [];
    const isRead = !labels.includes('UNREAD');
    const isImportant = labels.includes('IMPORTANT');

    return {
      id: message.id!,
      messageId: message.id!,
      userId: 'current_user', // Will be set by the calling function
      threadId: message.threadId || undefined,
      subject: getHeader('Subject') || '(No Subject)',
      sender: getHeader('From'),
      senderName: this.extractName(getHeader('From')),
      recipient: getHeader('To'),
      snippet: message.snippet || '',
      body: body || message.snippet || '',
      htmlBody: htmlBody || undefined,
      date: new Date(parseInt(message.internalDate!) || Date.now()),
      hasAttachments: attachments.length > 0,
      attachments: attachments.length > 0 ? attachments : null,
      labels: this.parseLabels(labels),
      isRead,
      isImportant,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  // Extract name from email address
  private extractName(fromHeader: string): string | undefined {
    if (!fromHeader) return undefined;
    
    const match = fromHeader.match(/^(.+?)\s*<.+>$/);
    if (match) {
      return match[1].replace(/['"]/g, '').trim();
    }
    
    return undefined;
  }

  // Parse Gmail labels to readable format
  private parseLabels(labelIds: string[]): string[] {
    const labelMap: { [key: string]: string } = {
      'INBOX': 'Inbox',
      'SENT': 'Sent',
      'DRAFT': 'Drafts',
      'SPAM': 'Spam',
      'TRASH': 'Trash',
      'UNREAD': 'Unread',
      'STARRED': 'Starred',
      'IMPORTANT': 'Important'
    };

    return labelIds.map(id => labelMap[id] || id).filter(label => 
      !['Unread', 'Important'].includes(label) // These are handled as boolean flags
    );
  }
}
