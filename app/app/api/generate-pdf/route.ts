
import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/session-manager';
import { Email } from '@/lib/types';

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { emailIds, type } = await request.json();

    if (!emailIds || emailIds.length === 0) {
      return NextResponse.json(
        { error: 'No emails selected for PDF generation' },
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
        { error: 'No valid emails found for PDF generation' },
        { status: 400 }
      );
    }

    // Sort emails by date
    selectedEmails.sort((a: Email, b: Email) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let pdfContent = '';

    if (type === 'SUMMARY_FORMAT') {
      // Generate AI summary format
      const emailContent = selectedEmails.map((email: Email) => ({
        subject: email.subject,
        sender: email.senderName || email.sender,
        date: email.date.toISOString(),
        content: email.body || email.snippet
      }));

      // Call LLM API for summary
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
              role: 'system',
              content: 'You are an expert email summarizer. Create a comprehensive yet concise summary of the provided emails, highlighting key points, decisions, action items, and important information. Format it in a clean, professional manner suitable for a PDF document.'
            },
            {
              role: 'user',
              content: `Please create a comprehensive summary of these emails:

${JSON.stringify(emailContent, null, 2)}

Include:
- Executive summary
- Key points and decisions
- Action items and deadlines
- Important dates and events
- People involved
- Next steps

Format the summary in a clear, professional manner.`
            }
          ],
          temperature: 0.3,
          max_tokens: 2000
        })
      });

      if (llmResponse.ok) {
        const llmData = await llmResponse.json();
        const summary = llmData.choices?.[0]?.message?.content || 'Summary could not be generated.';
        
        pdfContent = `
EMAIL SUMMARY REPORT
Generated on: ${new Date().toLocaleDateString()}
Number of emails: ${selectedEmails.length}

${summary}

---

ORIGINAL EMAILS INCLUDED:
${selectedEmails.map((email: Email) => `
• ${email.subject}
  From: ${email.senderName || email.sender}
  Date: ${email.date.toLocaleDateString()}
`).join('')}
        `.trim();
      } else {
        throw new Error('Failed to generate AI summary');
      }
    } else {
      // Generate original format
      pdfContent = `
EMAIL EXPORT REPORT
Generated on: ${new Date().toLocaleDateString()}
Number of emails: ${selectedEmails.length}

${selectedEmails.map((email: Email, index: number) => `
EMAIL ${index + 1}
============================================

Subject: ${email.subject}
From: ${email.senderName || email.sender} <${email.sender}>
To: ${email.recipient}
Date: ${email.date.toLocaleString()}
${email.hasAttachments ? 'Attachments: Yes' : ''}
${email.labels.length > 0 ? `Labels: ${email.labels.join(', ')}` : ''}

Content:
${email.body || email.snippet}

${email.hasAttachments && email.attachments ? `
Attachments:
${Array.isArray(email.attachments) ? 
  email.attachments.map((att: any) => `- ${att.name} (${att.size || 'Unknown size'})`).join('\n') :
  '- Attachment available'
}` : ''}

============================================
`).join('\n')}
      `.trim();
    }

    // Create a simple text-based PDF response
    // In a real implementation, you would use a PDF library like PDFKit or Puppeteer
    const pdfBuffer = Buffer.from(pdfContent, 'utf-8');

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="emails-${type.toLowerCase()}-${Date.now()}.txt"`,
        'Content-Length': pdfBuffer.length.toString()
      }
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    return NextResponse.json(
      { error: 'PDF generation failed. Please try again.' },
      { status: 500 }
    );
  }
}
