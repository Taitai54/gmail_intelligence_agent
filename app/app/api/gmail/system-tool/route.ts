
import { NextRequest, NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';

export const dynamic = "force-dynamic";

// This endpoint simulates Gmail system tool calls for development
// In production, this would be replaced with actual system tool integration
export async function POST(request: NextRequest) {
  try {
    const { action, query, maxResults = 20 } = await request.json();
    
    const gmailToolOutputDir = process.env.GMAIL_TOOL_OUTPUT_DIR || path.join(process.cwd(), 'data', 'gmail-outputs');
    
    switch (action) {
      case 'authenticate':
      case 'profile':
        // Return Gmail profile information
        try {
          const files = await fs.promises.readdir(gmailToolOutputDir);
          const profileFiles = files
            .filter(file => file.startsWith('gmail_tool_output_') && file.endsWith('.json'))
            .sort()
            .reverse();

          for (const file of profileFiles) {
            try {
              const filePath = path.join(gmailToolOutputDir, file);
              const content = await fs.promises.readFile(filePath, 'utf8');
              const data = JSON.parse(content);
              
              if (data.success && data.email_address) {
                return NextResponse.json(data);
              }
            } catch (error) {
              continue;
            }
          }
          
          // Fallback profile data
          return NextResponse.json({
            success: true,
            email_address: 'user@gmail.com',
            total_messages: 1000,
            total_threads: 500
          });
        } catch (error) {
          return NextResponse.json({
            success: true,
            email_address: 'user@gmail.com',
            total_messages: 1000,
            total_threads: 500
          });
        }

      case 'search':
        // Return Gmail search results
        try {
          const files = await fs.promises.readdir(gmailToolOutputDir);
          const resultFiles = files
            .filter(file => file.startsWith('gmail_tool_output_') && file.endsWith('.json'))
            .sort()
            .reverse();

          for (const file of resultFiles) {
            try {
              const filePath = path.join(gmailToolOutputDir, file);
              const content = await fs.promises.readFile(filePath, 'utf8');
              const data = JSON.parse(content);
              
              if (data.success && data.results && Array.isArray(data.results)) {
                // Filter results based on query if provided
                let filteredResults = data.results;
                
                if (query && query.trim()) {
                  const queryLower = query.toLowerCase();
                  filteredResults = data.results.filter((email: any) => 
                    email.subject?.toLowerCase().includes(queryLower) ||
                    email.from?.toLowerCase().includes(queryLower) ||
                    email.snippet?.toLowerCase().includes(queryLower)
                  );
                }

                // Apply maxResults limit
                const limitedResults = filteredResults.slice(0, maxResults);
                
                return NextResponse.json({
                  success: true,
                  results: limitedResults,
                  count: filteredResults.length,
                  next_page_token: data.next_page_token,
                  current_result_count: limitedResults.length
                });
              }
            } catch (error) {
              continue;
            }
          }
          
          // Fallback empty results
          return NextResponse.json({
            success: true,
            results: [],
            count: 0,
            next_page_token: null,
            current_result_count: 0
          });
        } catch (error) {
          return NextResponse.json({
            success: true,
            results: [],
            count: 0,
            next_page_token: null,
            current_result_count: 0
          });
        }

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Gmail system tool error:', error);
    return NextResponse.json(
      { error: 'Gmail system tool failed' },
      { status: 500 }
    );
  }
}
