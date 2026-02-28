
# Gmail Intelligence Agent - OAuth Setup Guide

This guide walks you through setting up Google OAuth 2.0 authentication for the Gmail Intelligence Agent to enable real Gmail API access.

## Prerequisites

- A Google account
- Access to Google Cloud Console
- The Gmail Intelligence Agent application running

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Create Project" or select an existing project
3. Give your project a name (e.g., "Gmail Intelligence Agent")
4. Note your Project ID for later use

## Step 2: Enable Gmail API

1. In the Google Cloud Console, navigate to "APIs & Services" > "Library"
2. Search for "Gmail API"
3. Click on "Gmail API" and click "Enable"
4. Also enable "Google+ API" for user profile information

## Step 3: Configure OAuth Consent Screen

1. Go to "APIs & Services" > "OAuth consent screen"
2. Choose "External" user type (unless you have a Google Workspace account)
3. Fill in the required information:
   - **App name**: Gmail Intelligence Agent
   - **User support email**: Your email address
   - **Developer contact information**: Your email address
4. Add scopes (click "Add or Remove Scopes"):
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/gmail.modify`
   - `https://www.googleapis.com/auth/userinfo.email`
   - `https://www.googleapis.com/auth/userinfo.profile`
5. Add test users (your Gmail account) if the app is in testing mode
6. Save and continue through all steps

## Step 4: Create OAuth Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Choose "Web application" as the application type
4. Give it a name (e.g., "Gmail Intelligence Web Client")
5. Add authorized redirect URIs:
   - For development: `http://localhost:3000/api/auth/callback/google`
   - For production: `https://yourdomain.com/api/auth/callback/google`
6. Click "Create"
7. Copy the **Client ID** and **Client Secret**

## Step 5: Update Environment Variables

1. Open your `.env` file in the application root
2. Update the following variables with your Google OAuth credentials:

```env
# Google OAuth Configuration for Gmail API
GOOGLE_CLIENT_ID=your_actual_client_id_here
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/callback/google

# For production deployment, update the redirect URI:
# GOOGLE_REDIRECT_URI=https://yourdomain.com/api/auth/callback/google
```

## Step 6: Generate NextAuth Secret

1. Generate a secure random string for NextAuth:
```bash
openssl rand -base64 32
```

2. Update the `NEXTAUTH_SECRET` in your `.env` file:
```env
NEXTAUTH_SECRET=your_generated_secret_here
```

## Step 7: Test the Setup

1. Start your development server:
```bash
cd /path/to/gmail_intelligence_agent/app
yarn dev
```

2. Open your browser and go to `http://localhost:3000`
3. Click "Connect Gmail Account"
4. You should be redirected to Google's OAuth consent screen
5. Grant the requested permissions
6. You should be redirected back to the application with a successful connection

## Troubleshooting

### Common Issues

**Error: "redirect_uri_mismatch"**
- Make sure the redirect URI in Google Console exactly matches the one in your `.env` file
- Check for typos, extra slashes, or protocol mismatches

**Error: "access_blocked"**
- Your OAuth consent screen might not be approved
- Add your test email to the test users list in Google Console
- Make sure all required scopes are added

**Error: "unauthorized_client"**
- Check that your Client ID and Client Secret are correct
- Ensure the Gmail API is enabled in your Google Cloud project

**Error: "invalid_grant"**
- This usually happens with refresh tokens
- Try disconnecting and reconnecting your Gmail account

### Environment Variables Checklist

Make sure your `.env` file has all required variables:

```env
# Google OAuth (required)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret  
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/callback/google

# NextAuth (required)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_secure_secret

# Database (already configured)
DATABASE_URL=your_database_url

# AbacusAI (already configured)
ABACUSAI_API_KEY=your_api_key
```

## Production Deployment

When deploying to production:

1. Update `GOOGLE_REDIRECT_URI` to use your production domain
2. Update `NEXTAUTH_URL` to your production URL
3. Add the production redirect URI to your Google OAuth client
4. Ensure all environment variables are properly set in your production environment

## Security Notes

- Never commit your `.env` file to version control
- Keep your Client Secret secure and never expose it in client-side code
- Regularly rotate your NextAuth secret
- Review and limit the OAuth scopes to only what's necessary
- Consider setting up OAuth consent screen verification for production apps

## Support

If you encounter issues:

1. Check the browser console for error messages
2. Review the server logs for detailed error information
3. Verify all environment variables are set correctly
4. Ensure your Google Cloud project has the correct APIs enabled
5. Double-check the OAuth consent screen configuration

For additional help, refer to the [Google OAuth 2.0 documentation](https://developers.google.com/identity/protocols/oauth2) and [Gmail API documentation](https://developers.google.com/gmail/api).
