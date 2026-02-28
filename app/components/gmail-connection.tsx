
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Mail, LogIn, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface GmailConnectionProps {
  isConnected: boolean;
  userEmail?: string;
  userName?: string;
  accessToken?: string;
  refreshToken?: string;
  onConnectionChange: (connected: boolean, email?: string, name?: string, accessToken?: string, refreshToken?: string) => void;
}

export function GmailConnection({ 
  isConnected, 
  userEmail, 
  userName,
  accessToken,
  refreshToken,
  onConnectionChange 
}: GmailConnectionProps) {
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    
    try {
      // Call the auth API to get OAuth URL or check existing auth
      const response = await fetch('/api/gmail/auth');
      const data = await response.json();
      
      if (data.success) {
        if (data.isAuthenticated && data.userProfile) {
          // User is already authenticated
          onConnectionChange(
            true, 
            data.userProfile.emailAddress,
            data.userProfile.displayName || data.userProfile.emailAddress,
            'oauth_token', // Placeholder for OAuth token
            'oauth_refresh_token'
          );
          toast.success('Successfully connected to Gmail!');
        } else if (data.authUrl) {
          // Redirect to Google OAuth
          toast.info('Redirecting to Google for authentication...');
          window.location.href = data.authUrl;
          return; // Don't set isConnecting to false yet
        }
      } else {
        throw new Error(data.error || 'Failed to initiate Gmail authentication');
      }
    } catch (error) {
      console.error('Authentication error:', error);
      toast.error('Failed to connect to Gmail');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      // Call the disconnect API
      await fetch('/api/gmail/disconnect', { method: 'POST' });
      
      // Clear local state
      onConnectionChange(false);
      toast.info('Disconnected from Gmail');
    } catch (error) {
      console.error('Disconnect error:', error);
      toast.error('Failed to disconnect from Gmail');
    }
  };

  if (isConnected) {
    return (
      <Card className="border-green-200 bg-green-50">
        <CardHeader className="flex flex-row items-center space-y-0 pb-3">
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <CardTitle className="text-lg text-green-800">Gmail Connected</CardTitle>
          </div>
          <Badge variant="secondary" className="ml-auto bg-green-100 text-green-700">
            Active
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700">Connected as:</p>
              <p className="font-medium text-green-800">{userName || userEmail}</p>
              {userName && <p className="text-sm text-green-600">{userEmail}</p>}
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleDisconnect}
              className="border-green-300 text-green-700 hover:bg-green-100"
            >
              Disconnect
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-blue-200 bg-blue-50">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Mail className="h-5 w-5 text-blue-600" />
          <CardTitle className="text-blue-800">Connect to Gmail</CardTitle>
        </div>
        <CardDescription className="text-blue-600">
          Connect your Gmail account to access intelligent email management features
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button 
          onClick={handleConnect} 
          disabled={isConnecting}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {isConnecting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <LogIn className="mr-2 h-4 w-4" />
              Connect Gmail Account
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
