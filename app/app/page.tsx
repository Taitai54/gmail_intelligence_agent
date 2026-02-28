
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GmailConnection } from '@/components/gmail-connection';
import { SearchInterface } from '@/components/search-interface';
import { EmailResults } from '@/components/email-results';
import { ActionHub } from '@/components/action-hub';
import { Mail, Search, Sparkles, FileText, Zap } from 'lucide-react';
import { SearchFilters, SearchResult, Email } from '@/lib/types';
import { toast } from 'sonner';

export default function HomePage() {
  const [isGmailConnected, setIsGmailConnected] = useState(false);
  const [userEmail, setUserEmail] = useState<string>();
  const [userName, setUserName] = useState<string>();
  const [accessToken, setAccessToken] = useState<string>();
  const [refreshToken, setRefreshToken] = useState<string>();
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Handle OAuth callback and check authentication status on load
  useEffect(() => {
    const handleOAuthCallback = async () => {
      // Check URL parameters for OAuth callback
      const urlParams = new URLSearchParams(window.location.search);
      const connected = urlParams.get('connected');
      const error = urlParams.get('error');

      if (connected === 'true') {
        // OAuth callback successful - check authentication status
        try {
          const response = await fetch('/api/gmail/auth');
          const data = await response.json();
          
          if (data.success && data.isAuthenticated && data.userProfile) {
            handleConnectionChange(
              true,
              data.userProfile.emailAddress,
              data.userProfile.displayName || data.userProfile.emailAddress,
              'oauth_token',
              'oauth_refresh_token'
            );
            toast.success('Successfully connected to Gmail!');
            
            // Clean up URL parameters
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        } catch (error) {
          console.error('Error checking auth status after callback:', error);
          toast.error('Failed to complete Gmail connection');
        }
      } else if (error) {
        // Handle OAuth errors
        let errorMessage = 'Failed to connect to Gmail';
        switch (error) {
          case 'oauth_denied':
            errorMessage = 'Gmail access was denied. Please try again.';
            break;
          case 'no_code':
            errorMessage = 'No authorization code received from Google.';
            break;
          case 'auth_failed':
            errorMessage = 'Gmail authentication failed. Please try again.';
            break;
          case 'callback_error':
            errorMessage = 'OAuth callback error. Please try again.';
            break;
        }
        toast.error(errorMessage);
        
        // Clean up URL parameters
        window.history.replaceState({}, document.title, window.location.pathname);
      } else {
        // Check if user is already authenticated on page load
        try {
          const response = await fetch('/api/gmail/auth');
          const data = await response.json();
          
          if (data.success && data.isAuthenticated && data.userProfile) {
            handleConnectionChange(
              true,
              data.userProfile.emailAddress,
              data.userProfile.displayName || data.userProfile.emailAddress,
              'oauth_token',
              'oauth_refresh_token'
            );
          }
        } catch (error) {
          console.error('Error checking auth status on load:', error);
          // Don't show error toast for this - user might not be authenticated yet
        }
      }
    };

    handleOAuthCallback();
  }, []);

  // Handle Gmail connection status
  const handleConnectionChange = (connected: boolean, email?: string, name?: string, newAccessToken?: string, newRefreshToken?: string) => {
    setIsGmailConnected(connected);
    setUserEmail(email);
    setUserName(name);
    setAccessToken(newAccessToken);
    setRefreshToken(newRefreshToken);
    
    if (!connected) {
      // Clear data when disconnected
      setSearchResult(null);
      setSelectedEmails([]);
      setAccessToken(undefined);
      setRefreshToken(undefined);
      setUserName(undefined);
    }
  };

  // Handle search functionality
  const handleSearch = async (query: string, filters: SearchFilters) => {
    if (!isGmailConnected) {
      toast.error('Please connect to Gmail first');
      return;
    }

    setIsSearching(true);
    setCurrentPage(1);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          filters,
          page: 1,
          pageSize: 20
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        if (response.status === 401) {
          // Authentication expired
          toast.error('Gmail connection lost. Please reconnect.');
          handleConnectionChange(false);
          return;
        }
        throw new Error(result.error || 'Search failed');
      }
      
      setSearchResult(result);
      setSelectedEmails([]); // Clear previous selections
    } catch (error) {
      toast.error('Search failed. Please try again.');
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle page changes
  const handlePageChange = async (page: number) => {
    if (!searchResult || isSearching) return;

    setIsSearching(true);
    setCurrentPage(page);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: '', // Will be maintained by backend
          filters: {},
          page,
          pageSize: 20
        })
      });

      if (!response.ok) throw new Error('Search failed');
      
      const result = await response.json();
      setSearchResult(result);
    } catch (error) {
      toast.error('Failed to load page. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  // Handle email selection
  const handleEmailSelection = (emailId: string, selected: boolean) => {
    setSelectedEmails(prev => {
      if (selected) {
        return prev.includes(emailId) ? prev : [...prev, emailId];
      } else {
        return prev.filter(id => id !== emailId);
      }
    });
  };

  // Handle bulk selection
  const handleBulkSelection = (type: 'all' | 'none' | 'page') => {
    switch (type) {
      case 'all':
        if (searchResult) {
          // This would need to be handled differently for true "select all"
          // For now, select all on current page
          setSelectedEmails(searchResult.emails.map(email => email.id));
        }
        break;
      case 'none':
        setSelectedEmails([]);
        break;
      case 'page':
        if (searchResult) {
          setSelectedEmails(searchResult.emails.map(email => email.id));
        }
        break;
    }
  };

  // Hero section for non-connected state
  if (!isGmailConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        {/* Header */}
        <header className="sticky top-0 z-50 glass-effect border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-3">
                <div className="bg-blue-600 p-2 rounded-lg">
                  <Mail className="h-6 w-6 text-white" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Gmail Intelligence Agent</h1>
              </div>
            </div>
          </div>
        </header>

        {/* Hero Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center mb-12">
            <div className="animate-slide-up">
              <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
                Unlock the Knowledge in Your{' '}
                <span className="hero-gradient bg-clip-text text-transparent">Inbox</span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
                Go beyond simple search. Extract insights, generate summaries, and manage your emails 
                with AI-powered intelligence.
              </p>
            </div>
          </div>

          {/* Gmail Connection Card */}
          <div className="max-w-md mx-auto mb-12">
            <GmailConnection
              isConnected={isGmailConnected}
              userEmail={userEmail}
              userName={userName}
              accessToken={accessToken}
              refreshToken={refreshToken}
              onConnectionChange={handleConnectionChange}
            />
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <Card className="text-center border-blue-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Search className="h-6 w-6 text-blue-600" />
                </div>
                <CardTitle className="text-blue-800">Intelligent Search</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Use natural language to find emails with AI-powered understanding that goes beyond keywords.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center border-purple-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="bg-purple-100 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="h-6 w-6 text-purple-600" />
                </div>
                <CardTitle className="text-purple-800">AI Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Extract insights, summarize conversations, and identify action items with advanced AI.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center border-green-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-6 w-6 text-green-600" />
                </div>
                <CardTitle className="text-green-800">Export & Automate</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Generate PDFs, export to JSON, and integrate with automation tools like n8n and Make.com.
                </CardDescription>
              </CardContent>
            </Card>
          </div>

          {/* CTA Section */}
          <div className="text-center">
            <Card className="max-w-2xl mx-auto border-2 border-blue-200 bg-blue-50">
              <CardContent className="pt-6">
                <div className="flex items-center justify-center mb-4">
                  <Zap className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-2xl font-bold text-blue-800 mb-2">
                  Ready to Transform Your Email Experience?
                </h3>
                <p className="text-blue-600 mb-6">
                  Connect your Gmail account and start exploring the intelligent features.
                </p>
                <Button 
                  size="lg" 
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={() => document.querySelector('[data-gmail-connect]')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Get Started Now
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  // Main application interface for connected state
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">Gmail Intelligence Agent</h1>
            </div>
            <div className="flex items-center space-x-4">
              <GmailConnection
                isConnected={isGmailConnected}
                userEmail={userEmail}
                userName={userName}
                accessToken={accessToken}
                refreshToken={refreshToken}
                onConnectionChange={handleConnectionChange}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Application */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-4 gap-6 h-full">
          {/* Left Panel - Search Interface */}
          <div className="lg:col-span-1">
            <SearchInterface
              onSearch={handleSearch}
              isLoading={isSearching}
            />
          </div>

          {/* Center Panel - Email Results */}
          <div className="lg:col-span-2">
            <EmailResults
              searchResult={searchResult}
              selectedEmails={selectedEmails}
              onEmailSelection={handleEmailSelection}
              onBulkSelection={handleBulkSelection}
              isLoading={isSearching}
              onPageChange={handlePageChange}
            />
          </div>

          {/* Right Panel - Action Hub */}
          <div className="lg:col-span-1">
            <ActionHub
              selectedEmails={selectedEmails}
              onClearSelection={() => setSelectedEmails([])}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
