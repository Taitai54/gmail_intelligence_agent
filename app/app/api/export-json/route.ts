
import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/session-manager';
import { Email } from '@/lib/types';

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { emailIds } = await request.json();

    if (!emailIds || emailIds.length === 0) {
      return NextResponse.json(
        { error: 'No emails selected for export' },
        { status: 400 }
      );
    }

    // Check if user is authenticated
    if (!SessionManager.isAuthenticated()) {
      return NextResponse.json(
        { error: 'Please connect to Gmail first' },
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

    // Get specific emails by ID
    const selectedEmails: Email[] = [];
    for (const emailId of emailIds) {
      try {
        const email = await gmailService.getEmail(emailId);
        selectedEmails.push(email);
      } catch (error) {
        console.warn(`Failed to get email ${emailId}:`, error);
      }
    }
    
    if (selectedEmails.length === 0) {
      return NextResponse.json(
        { error: 'No valid emails found for export' },
        { status: 400 }
      );
    }

    // Sort emails by date
    selectedEmails.sort((a: Email, b: Email) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Create export data optimized for automation tools
    const exportData = {
      metadata: {
        exportDate: new Date().toISOString(),
        totalEmails: selectedEmails.length,
        dateRange: {
          earliest: selectedEmails[0]?.date,
          latest: selectedEmails[selectedEmails.length - 1]?.date
        },
        exportedBy: 'Gmail Intelligence Agent',
        version: '1.0.0'
      },
      emails: selectedEmails.map((email: Email) => ({
        id: email.id,
        messageId: email.messageId,
        threadId: email.threadId,
        subject: email.subject,
        sender: {
          email: email.sender,
          name: email.senderName
        },
        recipient: email.recipient,
        content: {
          snippet: email.snippet,
          body: email.body,
          htmlBody: email.htmlBody
        },
        metadata: {
          date: email.date,
          hasAttachments: email.hasAttachments,
          attachments: email.attachments,
          labels: email.labels,
          isRead: email.isRead,
          isImportant: email.isImportant
        }
      })),
      summary: {
        totalSenders: [...new Set(selectedEmails.map((e: Email) => e.sender))].length,
        hasAttachments: selectedEmails.filter((e: Email) => e.hasAttachments).length,
        unreadCount: selectedEmails.filter((e: Email) => !e.isRead).length,
        importantCount: selectedEmails.filter((e: Email) => e.isImportant).length,
        allLabels: [...new Set(selectedEmails.flatMap((e: Email) => e.labels))],
        dateRange: {
          start: selectedEmails[0]?.date,
          end: selectedEmails[selectedEmails.length - 1]?.date,
          daysSpanned: selectedEmails.length > 1 ? 
            Math.ceil((new Date(selectedEmails[selectedEmails.length - 1].date).getTime() - 
                      new Date(selectedEmails[0].date).getTime()) / (1000 * 60 * 60 * 24)) : 0
        }
      },
      automationHelpers: {
        senderList: [...new Set(selectedEmails.map((e: Email) => e.sender))],
        subjectKeywords: extractKeywords(selectedEmails.map((e: Email) => e.subject)),
        actionItems: extractActionItems(selectedEmails),
        mentions: extractMentions(selectedEmails)
      }
    };

    return NextResponse.json(exportData);
  } catch (error) {
    console.error('JSON export error:', error);
    return NextResponse.json(
      { error: 'Export failed. Please try again.' },
      { status: 500 }
    );
  }
}

// Helper function to extract keywords from subjects
function extractKeywords(subjects: string[]): string[] {
  const commonWords = new Set(['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'a', 'an']);
  
  const allWords = subjects
    .join(' ')
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 2 && !commonWords.has(word));

  const wordCount = allWords.reduce((acc, word) => {
    acc[word] = (acc[word] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return Object.entries(wordCount)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([word]) => word);
}

// Helper function to extract potential action items
function extractActionItems(emails: any[]): string[] {
  const actionWords = ['todo', 'action', 'need to', 'must', 'should', 'please', 'due', 'deadline', 'urgent', 'asap', 'follow up', 'complete', 'finish', 'deliver'];
  const actionItems: string[] = [];

  emails.forEach((email: any) => {
    const content = (email.body || email.snippet).toLowerCase();
    actionWords.forEach(word => {
      if (content.includes(word)) {
        // Extract sentence containing the action word
        const sentences = (email.body || email.snippet).split(/[.!?]+/);
        const actionSentence = sentences.find((s: string) => s.toLowerCase().includes(word));
        if (actionSentence && actionSentence.trim().length > 10) {
          actionItems.push(actionSentence.trim());
        }
      }
    });
  });

  return [...new Set(actionItems)].slice(0, 10);
}

// Helper function to extract mentions (email addresses, names)
function extractMentions(emails: any[]): string[] {
  const mentions = new Set<string>();
  
  emails.forEach((email: any) => {
    const content = email.body || email.snippet;
    // Extract email addresses
    const emailMatches = content.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g);
    if (emailMatches) {
      emailMatches.forEach((emailAddr: string) => mentions.add(emailAddr));
    }
    
    // Extract potential names (capitalized words)
    const nameMatches = content.match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g);
    if (nameMatches) {
      nameMatches.forEach((name: string) => mentions.add(name));
    }
  });

  return Array.from(mentions).slice(0, 20);
}
