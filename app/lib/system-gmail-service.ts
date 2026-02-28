
import { Email } from './types';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);

// System Gmail service that uses actual Gmail system tools
export class SystemGmailService {
  private static instance: SystemGmailService;
  private isAuthenticated: boolean = false;
  private userProfile: any = null;
  private gmailToolOutputDir = process.env.GMAIL_TOOL_OUTPUT_DIR || path.join(process.cwd(), 'data', 'gmail-outputs');
  
  constructor() {
    // Will be initialized when needed
  }
  
  static getInstance(): SystemGmailService {
    if (!SystemGmailService.instance) {
      SystemGmailService.instance = new SystemGmailService();
    }
    return SystemGmailService.instance;
  }

  private async initializeFromSystemOutputs() {
    try {
      // Check if there are existing Gmail tool outputs
      const profileData = await this.getLatestGmailProfile();
      if (profileData) {
        this.isAuthenticated = true;
        this.userProfile = {
          emailAddress: profileData.email_address,
          displayName: profileData.email_address.split('@')[0],
          messagesTotal: profileData.total_messages,
          threadsTotal: profileData.total_threads
        };
      }
    } catch (error) {
      console.log('No existing Gmail connection found');
    }
  }

  // Synchronous version for quick authentication checks
  private initializeFromSystemOutputsSync() {
    try {
      const fs = require('fs');
      const path = require('path');
      
      const files = fs.readdirSync(this.gmailToolOutputDir);
      const profileFiles = files
        .filter((file: string) => file.startsWith('gmail_tool_output_') && file.endsWith('.json'))
        .sort()
        .reverse(); // Get most recent first

      for (const file of profileFiles) {
        try {
          const filePath = path.join(this.gmailToolOutputDir, file);
          const content = fs.readFileSync(filePath, 'utf8');
          const data = JSON.parse(content);
          
          // Check if this is a profile response (has email_address)
          if (data.success && data.email_address) {
            this.isAuthenticated = true;
            this.userProfile = {
              emailAddress: data.email_address,
              displayName: data.email_address.split('@')[0],
              messagesTotal: data.total_messages,
              threadsTotal: data.total_threads
            };
            return;
          }
        } catch (error) {
          continue; // Try next file
        }
      }
    } catch (error) {
      // No existing connection found
    }
  }

  // Get the latest Gmail profile from system tool outputs
  private async getLatestGmailProfile(): Promise<any> {
    try {
      const files = await fs.promises.readdir(this.gmailToolOutputDir);
      const profileFiles = files
        .filter(file => file.startsWith('gmail_tool_output_') && file.endsWith('.json'))
        .sort()
        .reverse(); // Get most recent first

      for (const file of profileFiles) {
        try {
          const filePath = path.join(this.gmailToolOutputDir, file);
          const content = await fs.promises.readFile(filePath, 'utf8');
          const data = JSON.parse(content);
          
          // Check if this is a profile response (has email_address)
          if (data.success && data.email_address) {
            return data;
          }
        } catch (error) {
          continue; // Try next file
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  // Get the latest Gmail search results from system tool outputs
  private async getLatestGmailResults(): Promise<any> {
    try {
      const files = await fs.promises.readdir(this.gmailToolOutputDir);
      const resultFiles = files
        .filter(file => file.startsWith('gmail_tool_output_') && file.endsWith('.json'))
        .sort()
        .reverse(); // Get most recent first

      for (const file of resultFiles) {
        try {
          const filePath = path.join(this.gmailToolOutputDir, file);
          const content = await fs.promises.readFile(filePath, 'utf8');
          const data = JSON.parse(content);
          
          // Check if this is a search response (has results array)
          if (data.success && data.results && Array.isArray(data.results)) {
            return data;
          }
        } catch (error) {
          continue; // Try next file
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  // Authenticate using Gmail system tools
  async authenticate(): Promise<{ success: boolean; userProfile: any }> {
    try {
      // Try to use existing system tool output first
      const profileData = await this.getLatestGmailProfile();
      
      if (profileData) {
        this.isAuthenticated = true;
        this.userProfile = {
          emailAddress: profileData.email_address,
          displayName: profileData.email_address.split('@')[0],
          messagesTotal: profileData.total_messages,
          threadsTotal: profileData.total_threads
        };

        return {
          success: true,
          userProfile: this.userProfile
        };
      } else {
        // If no existing data, this would trigger a new Gmail system tool call
        // For now, return authentication failure to indicate the need for system tool integration
        throw new Error('No Gmail connection available. Please connect Gmail through the system.');
      }
    } catch (error) {
      console.error('Authentication error:', error);
      this.isAuthenticated = false;
      this.userProfile = null;
      throw error;
    }
  }

  // Check if user is authenticated
  isUserAuthenticated(): boolean {
    if (!this.isAuthenticated) {
      // Try to initialize from existing system outputs
      this.initializeFromSystemOutputsSync();
    }
    return this.isAuthenticated;
  }

  // Get user profile information
  async getUserProfile() {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }
    
    return this.userProfile;
  }

  // Search emails using Gmail system tools
  async searchEmails(query: string = '', maxResults: number = 20, pageToken?: string) {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      // Get the latest Gmail search results from system tool outputs
      const result = await this.getLatestGmailResults();
      
      if (result && result.success) {
        // Filter results based on query if provided
        let filteredResults = result.results;
        
        if (query && query.trim()) {
          const queryLower = query.toLowerCase();
          filteredResults = result.results.filter((email: any) => 
            email.subject?.toLowerCase().includes(queryLower) ||
            email.from?.toLowerCase().includes(queryLower) ||
            email.snippet?.toLowerCase().includes(queryLower)
          );
        }

        // Apply maxResults limit
        const limitedResults = filteredResults.slice(0, maxResults);
        
        // Transform Gmail results to our Email interface
        const emails = limitedResults.map((email: any, index: number) => this.transformGmailToEmail(email, index));
        
        return {
          emails,
          nextPageToken: result.next_page_token,
          totalCount: filteredResults.length
        };
      } else {
        // Return empty results if no data available
        return {
          emails: [],
          nextPageToken: undefined,
          totalCount: 0
        };
      }
    } catch (error) {
      console.error('Search error:', error);
      
      // Return empty results instead of throwing to prevent crashes
      return {
        emails: [],
        nextPageToken: undefined,
        totalCount: 0
      };
    }
  }

  // Get specific email by ID using Gmail system tools
  async getEmail(messageId: string): Promise<Email> {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      const result = await this.getLatestGmailResults();
      
      if (result && result.success) {
        const email = result.results.find((e: any) => e.message_id === messageId);
        
        if (email) {
          return this.transformGmailToEmail(email, 0);
        }
      }
      
      throw new Error('Email not found');
    } catch (error) {
      console.error('Get email error:', error);
      throw error;
    }
  }

  // Disconnect user
  disconnect() {
    this.isAuthenticated = false;
    this.userProfile = null;
  }

  // Transform Gmail system tool result to our Email interface
  private transformGmailToEmail(gmailEmail: any, index: number): Email {
    // Parse sender name and email
    const senderMatch = gmailEmail.from?.match(/^(.+?)\s*<(.+?)>$/) || gmailEmail.from?.match(/^(.+)$/);
    const senderName = senderMatch ? senderMatch[1]?.replace(/"/g, '').trim() : gmailEmail.from;
    const senderEmail = senderMatch && senderMatch[2] ? senderMatch[2] : gmailEmail.from;

    // Parse date
    const date = gmailEmail.date ? new Date(gmailEmail.date) : new Date();

    // Generate consistent ID from message_id or use thread_id with index
    const id = gmailEmail.message_id || `${gmailEmail.thread_id}_${index}`;

    // Decode HTML entities in snippet
    const snippet = gmailEmail.snippet?.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&') || '';

    return {
      id,
      messageId: gmailEmail.message_id || id,
      userId: this.userProfile?.emailAddress || 'user',
      threadId: gmailEmail.thread_id,
      subject: gmailEmail.subject || '(No Subject)',
      sender: gmailEmail.from || 'Unknown Sender',
      senderName: senderName || 'Unknown',
      recipient: gmailEmail.to || this.userProfile?.emailAddress || '',
      snippet,
      body: gmailEmail.body || snippet,
      htmlBody: gmailEmail.html_body || undefined,
      date,
      hasAttachments: gmailEmail.has_attachments || false,
      attachments: gmailEmail.attachments || null,
      labels: this.extractLabels(gmailEmail),
      isRead: !gmailEmail.is_unread, // Gmail API uses is_unread, we use isRead
      isImportant: gmailEmail.is_important || false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  // Extract labels from Gmail email data
  private extractLabels(gmailEmail: any): string[] {
    const labels: string[] = [];
    
    // Add common labels based on Gmail data
    if (gmailEmail.labels) {
      labels.push(...gmailEmail.labels);
    }
    
    // Add inbox label if not present
    if (!labels.some(label => label.toLowerCase().includes('inbox'))) {
      labels.push('Inbox');
    }
    
    // Add important label if marked as important
    if (gmailEmail.is_important) {
      labels.push('Important');
    }
    
    // Add unread label if unread
    if (gmailEmail.is_unread) {
      labels.push('Unread');
    }

    return labels;
  }

  // Get fresh Gmail data by triggering system tools (would be called by system)
  async refreshGmailData(query?: string): Promise<void> {
    // This method would be used by the system to trigger fresh Gmail tool calls
    // For now, we work with existing system tool outputs
    console.log('Gmail data refresh requested');
  }
}
