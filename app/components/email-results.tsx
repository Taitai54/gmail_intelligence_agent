
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarInitials } from '@/components/ui/avatar';
import { 
  Mail, 
  Paperclip, 
  Star, 
  Clock, 
  ChevronLeft, 
  ChevronRight,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { Email, SearchResult } from '@/lib/types';
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { cn } from '@/lib/utils';

interface EmailResultsProps {
  searchResult: SearchResult | null;
  selectedEmails: string[];
  onEmailSelection: (emailId: string, selected: boolean) => void;
  onBulkSelection: (type: 'all' | 'none' | 'page') => void;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function EmailResults({ 
  searchResult, 
  selectedEmails, 
  onEmailSelection, 
  onBulkSelection,
  isLoading,
  onPageChange 
}: EmailResultsProps) {
  const [expandedEmail, setExpandedEmail] = useState<string | null>(null);

  if (isLoading) {
    return (
      <Card className="flex-1">
        <CardHeader>
          <CardTitle>Searching...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center space-x-3">
                  <div className="h-4 w-4 bg-gray-200 rounded"></div>
                  <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!searchResult) {
    return (
      <Card className="flex-1">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Mail className="h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Search Performed</h3>
          <p className="text-gray-500 text-center">
            Use the search interface to find emails in your inbox
          </p>
        </CardContent>
      </Card>
    );
  }

  if (searchResult.emails.length === 0) {
    return (
      <Card className="flex-1">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Mail className="h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Emails Found</h3>
          <p className="text-gray-500 text-center">
            Try adjusting your search criteria or filters
          </p>
        </CardContent>
      </Card>
    );
  }

  const formatEmailDate = (date: Date) => {
    if (isToday(date)) {
      return format(date, 'h:mm a');
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return format(date, 'MMM d');
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card className="flex-1">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5 text-blue-600" />
            <span>Email Results</span>
          </CardTitle>
          <div className="text-sm text-gray-500">
            Showing {searchResult.emails.length} of {searchResult.totalCount} emails
          </div>
        </div>
        
        {/* Bulk Actions */}
        <div className="flex items-center space-x-4 pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onBulkSelection('all')}
            className="text-blue-600 hover:text-blue-700"
          >
            Select All
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onBulkSelection('none')}
            className="text-gray-600 hover:text-gray-700"
          >
            Select None
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onBulkSelection('page')}
            className="text-gray-600 hover:text-gray-700"
          >
            Select Page
          </Button>
          {selectedEmails.length > 0 && (
            <Badge variant="secondary" className="bg-blue-100 text-blue-700">
              {selectedEmails.length} selected
            </Badge>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-2">
        {searchResult.emails.map((email) => (
          <div
            key={email.id}
            className={cn(
              "group border rounded-lg p-4 transition-all cursor-pointer hover:shadow-md",
              selectedEmails.includes(email.id) ? "bg-blue-50 border-blue-200" : "bg-white border-gray-200",
              !email.isRead && "border-l-4 border-l-blue-500"
            )}
            onClick={() => setExpandedEmail(expandedEmail === email.id ? null : email.id)}
          >
            <div className="flex items-start space-x-3">
              {/* Selection Checkbox */}
              <Checkbox
                checked={selectedEmails.includes(email.id)}
                onCheckedChange={(checked) => onEmailSelection(email.id, !!checked)}
                onClick={(e) => e.stopPropagation()}
                className="mt-1"
              />
              
              {/* Sender Avatar */}
              <Avatar className="h-8 w-8 mt-0.5">
                <AvatarFallback className="bg-gray-100 text-gray-600 text-xs">
                  {getInitials(email.senderName || email.sender)}
                </AvatarFallback>
              </Avatar>
              
              {/* Email Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <p className={cn(
                        "text-sm truncate",
                        !email.isRead ? "font-semibold text-gray-900" : "font-medium text-gray-700"
                      )}>
                        {email.senderName || email.sender}
                      </p>
                      {email.isImportant && <Star className="h-3 w-3 text-yellow-500 fill-current" />}
                      {email.hasAttachments && <Paperclip className="h-3 w-3 text-gray-500" />}
                    </div>
                    <h3 className={cn(
                      "text-sm mt-1 truncate",
                      !email.isRead ? "font-semibold text-gray-900" : "text-gray-800"
                    )}>
                      {email.subject}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                      {email.snippet}
                    </p>
                  </div>
                  
                  {/* Date and Status */}
                  <div className="flex flex-col items-end space-y-1 ml-4">
                    <div className="flex items-center space-x-1">
                      <Clock className="h-3 w-3 text-gray-400" />
                      <span className="text-xs text-gray-500">
                        {formatEmailDate(email.date)}
                      </span>
                    </div>
                    {!email.isRead ? (
                      <Circle className="h-2 w-2 text-blue-500 fill-current" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3 text-gray-400" />
                    )}
                  </div>
                </div>
                
                {/* Labels */}
                {email.labels.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {email.labels.map((label) => (
                      <Badge key={label} variant="outline" className="text-xs py-0">
                        {label}
                      </Badge>
                    ))}
                  </div>
                )}
                
                {/* Expanded Content */}
                {expandedEmail === email.id && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="prose prose-sm max-w-none">
                      <div className="whitespace-pre-wrap text-sm text-gray-700">
                        {email.body || email.snippet}
                      </div>
                    </div>
                    
                    {email.hasAttachments && email.attachments && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-gray-700 mb-2">Attachments:</p>
                        <div className="space-y-1">
                          {Array.isArray(email.attachments) ? (
                            email.attachments.map((attachment: any, idx: number) => (
                              <div key={idx} className="flex items-center space-x-2 text-xs text-gray-600">
                                <Paperclip className="h-3 w-3" />
                                <span>{attachment.name}</span>
                                {attachment.size && (
                                  <span className="text-gray-500">({attachment.size})</span>
                                )}
                              </div>
                            ))
                          ) : (
                            <div className="flex items-center space-x-2 text-xs text-gray-600">
                              <Paperclip className="h-3 w-3" />
                              <span>Attachment available</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {/* Pagination */}
        {searchResult.totalCount > searchResult.pageSize && (
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-gray-500">
              Page {searchResult.page} of {Math.ceil(searchResult.totalCount / searchResult.pageSize)}
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(searchResult.page - 1)}
                disabled={searchResult.page <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(searchResult.page + 1)}
                disabled={!searchResult.hasNextPage}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
