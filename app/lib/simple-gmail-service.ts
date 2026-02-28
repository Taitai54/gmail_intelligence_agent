
import { Email } from './types';

// Simplified Gmail service that doesn't require OAuth
export class SimpleGmailService {
  private static instance: SimpleGmailService;
  private isAuthenticated: boolean = false;
  private userProfile: any = null;
  
  constructor() {
    // Initialize with demo data
    this.initializeDemoData();
  }
  
  static getInstance(): SimpleGmailService {
    if (!SimpleGmailService.instance) {
      SimpleGmailService.instance = new SimpleGmailService();
    }
    return SimpleGmailService.instance;
  }

  private initializeDemoData() {
    // Set up demo user profile
    this.userProfile = {
      emailAddress: 'demo@example.com',
      displayName: 'Demo User',
      messagesTotal: 2847,
      threadsTotal: 1205
    };
  }

  // Simulate authentication without OAuth
  async authenticate(): Promise<{ success: boolean; userProfile: any }> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    this.isAuthenticated = true;
    return {
      success: true,
      userProfile: this.userProfile
    };
  }

  // Check if user is authenticated
  isUserAuthenticated(): boolean {
    return this.isAuthenticated;
  }

  // Get user profile information
  async getUserProfile() {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }
    
    return this.userProfile;
  }

  // Search emails with query and filters
  async searchEmails(query: string = '', maxResults: number = 20, pageToken?: string) {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Generate realistic mock emails based on search query
    const mockEmails = this.generateMockEmails(query, maxResults);
    
    return {
      emails: mockEmails,
      nextPageToken: undefined, // No pagination for demo
      totalCount: mockEmails.length
    };
  }

  // Get specific email by ID
  async getEmail(messageId: string): Promise<Email> {
    if (!this.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    // Find email by ID or return first mock email
    const mockEmails = this.generateMockEmails('', 1);
    const email = mockEmails.find(e => e.id === messageId) || mockEmails[0];
    
    return {
      ...email,
      id: messageId
    };
  }

  // Disconnect user
  disconnect() {
    this.isAuthenticated = false;
    this.userProfile = null;
  }

  // Generate realistic mock emails for demonstration
  private generateMockEmails(query: string, maxResults: number): Email[] {
    const senders = [
      { name: 'John Smith', email: 'john.smith@company.com' },
      { name: 'Sarah Johnson', email: 'sarah.j@marketing.com' },
      { name: 'Mike Wilson', email: 'mike.wilson@client.org' },
      { name: 'Emily Davis', email: 'emily.davis@support.com' },
      { name: 'Robert Brown', email: 'robert.brown@finance.com' },
      { name: 'Lisa Thompson', email: 'lisa.t@techcorp.com' },
      { name: 'David Martinez', email: 'david.m@sales.com' },
      { name: 'Jennifer Lee', email: 'jennifer.lee@hr.com' }
    ];

    const subjects = [
      'Quarterly Report Review',
      'Meeting Notes - Project Alpha',
      'Budget Approval Request',
      'Client Feedback Summary',
      'Team Update - Sprint 23',
      'Invoice #INV-2024-001',
      'Marketing Campaign Results',
      'System Maintenance Notice',
      'New Product Launch Update',
      'Performance Review Schedule',
      'Contract Renewal Discussion',
      'Weekly Status Report'
    ];

    const snippets = [
      'Thank you for your prompt response. I wanted to follow up on our discussion about the quarterly targets...',
      'Please find the attached document with the latest updates. Let me know if you have any questions...',
      'I hope this email finds you well. I wanted to share some important information regarding our upcoming project...',
      'Following up on our meeting yesterday, here are the action items we discussed...',
      'I wanted to reach out regarding the proposal we submitted last week. Could we schedule a call to discuss...',
      'The team has made significant progress on the deliverables. Here\'s a summary of what we\'ve accomplished...',
      'I\'m writing to confirm the details of our upcoming meeting. Please let me know if the time still works...',
      'Please review the attached files and provide your feedback by the end of the week...'
    ];

    const labels = [
      ['Inbox', 'Work'],
      ['Inbox', 'Important'],
      ['Inbox', 'Client'],
      ['Inbox', 'Project'],
      ['Sent'],
      ['Inbox', 'Finance'],
      ['Inbox', 'Marketing'],
      ['Inbox', 'Support']
    ];

    const emails: Email[] = [];
    
    for (let i = 0; i < Math.min(maxResults, 50); i++) {
      const sender = senders[i % senders.length];
      const subject = subjects[i % subjects.length];
      const snippet = snippets[i % snippets.length];
      const emailLabels = labels[i % labels.length];
      
      // Create realistic date (within last 30 days)
      const date = new Date();
      date.setDate(date.getDate() - Math.floor(Math.random() * 30));
      
      const email: Email = {
        id: `msg_${Date.now()}_${i}`,
        messageId: `msg_${Date.now()}_${i}`,
        userId: 'demo_user',
        threadId: `thread_${i}`,
        subject: subject,
        sender: `${sender.name} <${sender.email}>`,
        senderName: sender.name,
        recipient: 'demo@example.com',
        snippet: snippet,
        body: this.generateEmailBody(subject, sender.name, snippet),
        date: date,
        hasAttachments: Math.random() > 0.7,
        attachments: Math.random() > 0.7 ? [
          {
            name: 'document.pdf',
            size: '245KB',
            attachmentId: `att_${i}`
          }
        ] : null,
        labels: emailLabels,
        isRead: Math.random() > 0.3,
        isImportant: Math.random() > 0.8,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      emails.push(email);
    }

    // Filter based on query if provided
    if (query && query.trim()) {
      const queryLower = query.toLowerCase();
      return emails.filter(email => 
        email.subject.toLowerCase().includes(queryLower) ||
        email.sender.toLowerCase().includes(queryLower) ||
        (email.body || '').toLowerCase().includes(queryLower) ||
        email.snippet.toLowerCase().includes(queryLower)
      );
    }

    return emails;
  }

  private generateEmailBody(subject: string, senderName: string, snippet: string): string {
    return `Hi there,

${snippet}

Here are the key points we need to address:

1. Review the current status and identify any blockers
2. Coordinate with the team on next steps
3. Ensure all deliverables are on track
4. Schedule follow-up meetings as needed

Please let me know if you have any questions or concerns.

Best regards,
${senderName}

---
This is a demo email generated by the Gmail Intelligence Agent for demonstration purposes.`;
  }
}
