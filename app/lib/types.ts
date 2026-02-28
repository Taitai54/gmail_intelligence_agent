
export interface User {
  id: string;
  email: string;
  name?: string;
  gmailConnected: boolean;
  accessToken?: string;
  refreshToken?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Email {
  id: string;
  messageId: string;
  userId: string;
  threadId?: string;
  subject: string;
  sender: string;
  senderName?: string;
  recipient: string;
  snippet: string;
  body?: string;
  htmlBody?: string;
  date: Date;
  hasAttachments: boolean;
  attachments?: any;
  labels: string[];
  isRead: boolean;
  isImportant: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SearchFilters {
  keywords?: string;
  sender?: string;
  subject?: string;
  dateFrom?: Date;
  dateTo?: Date;
  hasAttachments?: boolean;
  labels?: string[];
  isRead?: boolean;
}

export interface SearchResult {
  emails: Email[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

export interface AnalysisResult {
  id: string;
  type: 'SUMMARY' | 'ACTION_ITEMS' | 'SENTIMENT' | 'TOPICS' | 'CUSTOM_QUERY';
  query?: string;
  result: any;
  createdAt: Date;
}

export interface PdfGenerationRequest {
  emailIds: string[];
  type: 'ORIGINAL_FORMAT' | 'SUMMARY_FORMAT';
  userId: string;
}
