
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  FileText, 
  BookOpen, 
  Sparkles, 
  Download, 
  FileJson,
  Loader2,
  CheckCircle
} from 'lucide-react';
import { AnalysisResult } from '@/lib/types';
import { toast } from 'sonner';

interface ActionHubProps {
  selectedEmails: string[];
  onClearSelection: () => void;
}

export function ActionHub({ selectedEmails, onClearSelection }: ActionHubProps) {
  const [analysisQuery, setAnalysisQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const isDisabled = selectedEmails.length === 0;

  const handleAnalysis = async () => {
    if (!analysisQuery.trim()) {
      toast.error('Please enter an analysis query');
      return;
    }

    setIsAnalyzing(true);
    
    try {
      const response = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailIds: selectedEmails,
          query: analysisQuery,
          type: 'CUSTOM_QUERY'
        })
      });

      if (!response.ok) throw new Error('Analysis failed');
      
      const result = await response.json();
      setAnalysisResult(result);
      toast.success('Analysis completed successfully!');
    } catch (error) {
      toast.error('Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePdfGeneration = async (type: 'original' | 'summary') => {
    setIsGeneratingPdf(true);
    
    try {
      const response = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailIds: selectedEmails,
          type: type === 'original' ? 'ORIGINAL_FORMAT' : 'SUMMARY_FORMAT'
        })
      });

      if (!response.ok) throw new Error('PDF generation failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `emails-${type}-${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success('PDF generated and downloaded successfully!');
    } catch (error) {
      toast.error('PDF generation failed. Please try again.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleJsonExport = async () => {
    setIsExporting(true);
    
    try {
      const response = await fetch('/api/export-json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailIds: selectedEmails
        })
      });

      if (!response.ok) throw new Error('Export failed');
      
      const data = await response.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `emails-export-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success('JSON export downloaded successfully!');
    } catch (error) {
      toast.error('Export failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const quickAnalysisPrompts = [
    'Summarize the main topics discussed in these emails',
    'Extract all action items and deadlines',
    'Identify key decisions made in these conversations',
    'Analyze the sentiment and tone of these emails',
    'List all people mentioned and their roles'
  ];

  return (
    <Card className="sticky top-4">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <span>Action Hub</span>
          </CardTitle>
          {selectedEmails.length > 0 && (
            <Badge variant="secondary" className="bg-purple-100 text-purple-700">
              {selectedEmails.length} selected
            </Badge>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {isDisabled ? (
          <div className="text-center py-8">
            <div className="text-gray-400 mb-2">
              <Sparkles className="h-8 w-8 mx-auto" />
            </div>
            <p className="text-sm text-gray-500">
              Select emails to unlock powerful actions
            </p>
          </div>
        ) : (
          <>
            {/* Selection Summary */}
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                {selectedEmails.length} email{selectedEmails.length !== 1 ? 's' : ''} selected
              </p>
              <Button variant="ghost" size="sm" onClick={onClearSelection}>
                Clear Selection
              </Button>
            </div>

            <Separator />

            {/* PDF Generation */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm flex items-center space-x-2">
                <FileText className="h-4 w-4 text-blue-600" />
                <span>Generate PDF</span>
              </h4>
              <div className="grid grid-cols-1 gap-2">
                <Button
                  onClick={() => handlePdfGeneration('original')}
                  disabled={isGeneratingPdf}
                  variant="outline"
                  className="justify-start"
                >
                  {isGeneratingPdf ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="mr-2 h-4 w-4" />
                  )}
                  Original Format
                </Button>
                <Button
                  onClick={() => handlePdfGeneration('summary')}
                  disabled={isGeneratingPdf}
                  variant="outline"
                  className="justify-start"
                >
                  {isGeneratingPdf ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <BookOpen className="mr-2 h-4 w-4" />
                  )}
                  AI Summary Format
                </Button>
              </div>
            </div>

            <Separator />

            {/* Knowledge Extraction */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm flex items-center space-x-2">
                <Sparkles className="h-4 w-4 text-purple-600" />
                <span>AI Analysis</span>
              </h4>
              
              {/* Quick Prompts */}
              <div className="space-y-2">
                <Label className="text-xs text-gray-600">Quick Analysis:</Label>
                <div className="flex flex-wrap gap-1">
                  {quickAnalysisPrompts.map((prompt, index) => (
                    <Button
                      key={index}
                      variant="ghost"
                      size="sm"
                      className="h-auto p-2 text-xs border border-gray-200 hover:bg-purple-50"
                      onClick={() => setAnalysisQuery(prompt)}
                    >
                      {prompt}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Custom Query */}
              <div className="space-y-2">
                <Label htmlFor="analysis-query" className="text-xs">Custom Analysis Query:</Label>
                <Textarea
                  id="analysis-query"
                  placeholder="What insights would you like to extract from these emails?"
                  value={analysisQuery}
                  onChange={(e) => setAnalysisQuery(e.target.value)}
                  className="min-h-[80px] text-sm"
                />
              </div>

              <Button
                onClick={handleAnalysis}
                disabled={isAnalyzing || !analysisQuery.trim()}
                className="w-full bg-purple-600 hover:bg-purple-700"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Analyze Emails
                  </>
                )}
              </Button>
            </div>

            {/* Analysis Results */}
            {analysisResult && (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-700">Analysis Complete</span>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-sm text-gray-700 whitespace-pre-wrap">
                    {typeof analysisResult.result === 'string' 
                      ? analysisResult.result 
                      : JSON.stringify(analysisResult.result, null, 2)
                    }
                  </div>
                </div>
              </div>
            )}

            <Separator />

            {/* JSON Export */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm flex items-center space-x-2">
                <FileJson className="h-4 w-4 text-green-600" />
                <span>Export Data</span>
              </h4>
              <Button
                onClick={handleJsonExport}
                disabled={isExporting}
                variant="outline"
                className="w-full justify-start"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Export to JSON
                  </>
                )}
              </Button>
              <p className="text-xs text-gray-500">
                Export selected emails and analysis results for automation tools like n8n or Make.com
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
