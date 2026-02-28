
# OAuth Redirect URI Mismatch Troubleshooting Guide

## Current Configuration Status
✅ **Application is correctly configured**
✅ **Environment variables are correct**
✅ **OAuth parameters are being sent correctly**

## Issue Analysis
The application is sending the correct redirect URI to Google:
```
https://gmail-intelligence-a-x1vn7e.abacusai.app/api/auth/callback/google
```

Since you're getting a `redirect_uri_mismatch` error, the issue is in the Google Cloud Console configuration.

## Step-by-Step Fix Instructions

### 1. Verify Google Cloud Console Configuration

1. **Go to Google Cloud Console**
   - Navigate to: https://console.cloud.google.com

2. **Select the Correct Project**
   - Make sure you're in the correct Google Cloud project
   - The project should contain your OAuth Client ID: `604654299253-md6t5jdks7jne2hocoasqf8udhn1u95f`

3. **Navigate to Credentials**
   - Go to: **APIs & Services** → **Credentials**

4. **Find Your OAuth 2.0 Client ID**
   - Look for the client ID: `604654299253-md6t5jdks7jne2hocoasqf8udhn1u95f.apps.googleusercontent.com`
   - Click on it to edit

5. **Check Authorized Redirect URIs**
   - In the "Authorized redirect URIs" section, you should see:
   ```
   https://gmail-intelligence-a-x1vn7e.abacusai.app/api/auth/callback/google
   ```

### 2. Common Issues and Fixes

**Issue A: Missing Redirect URI**
- If the redirect URI is missing, click "ADD URI" and add:
  ```
  https://gmail-intelligence-a-x1vn7e.abacusai.app/api/auth/callback/google
  ```

**Issue B: Incorrect Redirect URI**
- Common mistakes:
  - `http://` instead of `https://`
  - Missing `/api/auth/callback/google` path
  - Extra trailing slash: `...google/`
  - Wrong domain or subdomain

**Issue C: Multiple Redirect URIs**
- If you have multiple URIs, make sure the exact one above is included
- Remove any incorrect or test URIs

**Issue D: Wrong OAuth Client Type**
- Make sure the OAuth client is configured as "Web application"
- Not "Desktop application" or "Mobile application"

### 3. After Making Changes

1. **Save the configuration** in Google Cloud Console
2. **Wait 2-5 minutes** for changes to propagate
3. **Clear your browser cache** or try in an incognito window
4. **Test the OAuth flow** again

### 4. Verification Tools

You can use our debug endpoint to verify the configuration:
```
https://gmail-intelligence-a-x1vn7e.abacusai.app/api/debug/oauth
```

This will show you exactly what parameters are being sent to Google.

### 5. Alternative Debugging Steps

If the issue persists:

1. **Double-check the Client ID**
   - Make sure you're using the correct Google Cloud project
   - Verify the Client ID matches exactly

2. **Create a New OAuth Client**
   - Sometimes recreating the OAuth client resolves configuration issues
   - Use the same redirect URI: `https://gmail-intelligence-a-x1vn7e.abacusai.app/api/auth/callback/google`

3. **Check Domain Verification**
   - Make sure the domain `gmail-intelligence-a-x1vn7e.abacusai.app` is verified in your Google Cloud project
   - Go to "Domain verification" in the Google Cloud Console

### 6. Support Information

If you continue to experience issues:
- The application configuration is correct
- The issue is definitely in the Google Cloud Console setup
- Try creating a new OAuth 2.0 Client ID with the exact redirect URI above

**Expected Redirect URI (copy this exactly):**
```
https://gmail-intelligence-a-x1vn7e.abacusai.app/api/auth/callback/google
```

**Client ID for reference:**
```
604654299253-md6t5jdks7jne2hocoasqf8udhn1u95f.apps.googleusercontent.com
```
