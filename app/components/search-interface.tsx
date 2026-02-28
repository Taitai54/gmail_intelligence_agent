
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Search, ChevronDown, ChevronUp, Calendar as CalendarIcon, Sparkles } from 'lucide-react';
import { SearchFilters } from '@/lib/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface SearchInterfaceProps {
  onSearch: (query: string, filters: SearchFilters) => void;
  isLoading: boolean;
}

export function SearchInterface({ onSearch, isLoading }: SearchInterfaceProps) {
  const [query, setQuery] = useState('');
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({});

  const handleSearch = () => {
    onSearch(query, filters);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const updateFilter = (key: keyof SearchFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({});
    setQuery('');
  };

  return (
    <Card className="sticky top-4">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Search className="h-5 w-5 text-blue-600" />
          <span>Intelligent Search</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Natural Language Search */}
        <div className="space-y-2">
          <Label htmlFor="search-query">Search Query</Label>
          <div className="relative">
            <Sparkles className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              id="search-query"
              placeholder="Find emails from Acme Corp about Q3 project..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-10"
            />
          </div>
          <p className="text-xs text-gray-500">
            Use natural language to search your emails intelligently
          </p>
        </div>

        {/* Advanced Search */}
        <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between p-0 h-auto">
              <span className="text-sm font-medium">Advanced Search</span>
              {isAdvancedOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 mt-4">
            {/* Sender Filter */}
            <div className="space-y-2">
              <Label htmlFor="sender">From</Label>
              <Input
                id="sender"
                placeholder="sender@example.com"
                value={filters.sender || ''}
                onChange={(e) => updateFilter('sender', e.target.value)}
              />
            </div>

            {/* Subject Filter */}
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                placeholder="Meeting, Project, etc."
                value={filters.subject || ''}
                onChange={(e) => updateFilter('subject', e.target.value)}
              />
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>From Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !filters.dateFrom && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {filters.dateFrom ? format(filters.dateFrom, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={filters.dateFrom}
                      onSelect={(date) => updateFilter('dateFrom', date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>To Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !filters.dateTo && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {filters.dateTo ? format(filters.dateTo, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={filters.dateTo}
                      onSelect={(date) => updateFilter('dateTo', date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Options */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="has-attachments"
                  checked={filters.hasAttachments || false}
                  onCheckedChange={(checked) => updateFilter('hasAttachments', checked)}
                />
                <Label htmlFor="has-attachments">Has attachments</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is-unread"
                  checked={filters.isRead === false}
                  onCheckedChange={(checked) => updateFilter('isRead', checked ? false : undefined)}
                />
                <Label htmlFor="is-unread">Unread only</Label>
              </div>
            </div>

            <Button variant="outline" size="sm" onClick={clearFilters} className="w-full">
              Clear Filters
            </Button>
          </CollapsibleContent>
        </Collapsible>

        {/* Search Button */}
        <Button 
          onClick={handleSearch} 
          disabled={isLoading || (!query && Object.keys(filters).length === 0)}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {isLoading ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Searching...
            </>
          ) : (
            <>
              <Search className="mr-2 h-4 w-4" />
              Search Emails
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
