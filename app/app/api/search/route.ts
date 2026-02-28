
import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/session-manager';
import { SearchFilters, Email } from '@/lib/types';

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { query, filters, page = 1, pageSize = 20 } = await request.json();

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

    // Build Gmail search query from filters
    let gmailQuery = '';
    const queryParts: string[] = [];

    // Add natural language query
    if (query?.trim()) {
      queryParts.push(query.trim());
    }

    // Add sender filter
    if (filters?.sender) {
      queryParts.push(`from:${filters.sender}`);
    }

    // Add subject filter
    if (filters?.subject) {
      queryParts.push(`subject:${filters.subject}`);
    }

    // Add attachment filter
    if (filters?.hasAttachments !== undefined) {
      if (filters.hasAttachments) {
        queryParts.push('has:attachment');
      } else {
        queryParts.push('-has:attachment');
      }
    }

    // Add read status filter
    if (filters?.isRead !== undefined) {
      if (filters.isRead) {
        queryParts.push('-is:unread');
      } else {
        queryParts.push('is:unread');
      }
    }

    // Add date filters
    if (filters?.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      const dateStr = fromDate.toISOString().split('T')[0]; // YYYY-MM-DD format
      queryParts.push(`after:${dateStr}`);
    }

    if (filters?.dateTo) {
      const toDate = new Date(filters.dateTo);
      const dateStr = toDate.toISOString().split('T')[0]; // YYYY-MM-DD format
      queryParts.push(`before:${dateStr}`);
    }

    // Add label filters
    if (filters?.labels && filters.labels.length > 0) {
      filters.labels.forEach((label: string) => {
        queryParts.push(`label:${label}`);
      });
    }

    gmailQuery = queryParts.join(' ');

    // Search emails using the system Gmail service
    const searchResult = await gmailService.searchEmails(gmailQuery, pageSize);

    // Get user profile for consistent userId
    const userProfile = await gmailService.getUserProfile();
    
    // Add userId to emails for consistency
    const emailsWithUserId = searchResult.emails.map((email: Email) => ({
      ...email,
      userId: userProfile?.emailAddress || 'user'
    }));

    const result = {
      emails: emailsWithUserId,
      totalCount: searchResult.totalCount,
      page,
      pageSize,
      hasNextPage: !!searchResult.nextPageToken
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Search error:', error);
    
    // Check if it's an authentication error
    if (error instanceof Error && error.message.includes('Not authenticated')) {
      return NextResponse.json(
        { error: 'Please connect to Gmail first' },
        { status: 401 }
      );
    }
    
    return NextResponse.json(
      { error: 'Search failed. Please try again.' },
      { status: 500 }
    );
  }
}
