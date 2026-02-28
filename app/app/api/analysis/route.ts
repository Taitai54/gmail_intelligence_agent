
import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/session-manager';

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { emailIds, analysisType } = await request.json();

    if (!emailIds || !Array.isArray(emailIds) || emailIds.length === 0) {
      return NextResponse.json(
        { error: 'Please provide email IDs for analysis' },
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

    // Get the emails for analysis
    const emails = [];
    for (const emailId of emailIds) {
      try {
        const email = await gmailService.getEmail(emailId);
        emails.push(email);
      } catch (error) {
        console.warn(`Failed to get email ${emailId}:`, error);
      }
    }

    if (emails.length === 0) {
      return NextResponse.json(
        { error: 'No valid emails found for analysis' },
        { status: 404 }
      );
    }

    // Prepare email content for LLM analysis
    const emailContent = emails.map(email => ({
      subject: email.subject,
      sender: email.sender,
      date: email.date,
      snippet: email.snippet,
      body: email.body || email.snippet
    }));

    // Prepare analysis prompt based on type
    let analysisPrompt = '';
    switch (analysisType) {
      case 'summary':
        analysisPrompt = `Please provide a comprehensive summary of the following ${emails.length} email(s). Include the main topics, key information, and any action items mentioned.`;
        break;
      case 'sentiment':
        analysisPrompt = `Please analyze the sentiment and tone of the following ${emails.length} email(s). Identify the overall mood, any concerns, positive aspects, and emotional tone.`;
        break;
      case 'action_items':
        analysisPrompt = `Please extract all action items, tasks, deadlines, and follow-up requirements from the following ${emails.length} email(s). List them clearly with any mentioned deadlines.`;
        break;
      case 'contacts':
        analysisPrompt = `Please extract all people, companies, and contact information mentioned in the following ${emails.length} email(s). Include names, email addresses, phone numbers, and any organizational affiliations.`;
        break;
      default:
        analysisPrompt = `Please analyze the following ${emails.length} email(s) and provide insights including summary, sentiment, action items, and key contacts.`;
    }

    // Make LLM API call
    const llmResponse = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [
          {
            role: 'user',
            content: `${analysisPrompt}

Email Content:
${emailContent.map((email, index) => `
Email ${index + 1}:
Subject: ${email.subject}
From: ${email.sender}
Date: ${email.date}
Content: ${email.body}
---
`).join('\n')}`
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      })
    });

    if (!llmResponse.ok) {
      throw new Error(`LLM API error: ${llmResponse.status}`);
    }

    const llmData = await llmResponse.json();
    const analysis = llmData.choices?.[0]?.message?.content || 'Analysis could not be completed.';

    return NextResponse.json({
      success: true,
      analysis,
      analysisType,
      emailCount: emails.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Analysis error:', error);
    
    if (error instanceof Error && error.message.includes('Not authenticated')) {
      return NextResponse.json(
        { error: 'Please connect to Gmail first' },
        { status: 401 }
      );
    }
    
    return NextResponse.json(
      { error: 'Analysis failed. Please try again.' },
      { status: 500 }
    );
  }
}
