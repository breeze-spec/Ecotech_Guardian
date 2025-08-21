import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTranslationHook } from '@/hooks/use-translation';
import { FileText, Download, Eye, Calendar, MapPin, AlertTriangle, TrendingDown, TrendingUp, Shield } from 'lucide-react';
import UNEPDecisionPanel from './UNEPDecisionPanel';
import { format } from 'date-fns';
import type { Report } from '@shared/schema';

interface ReportsViewProps {
  className?: string;
}

interface UNEPDecision {
  priority: 'immediate' | 'urgent' | 'moderate' | 'monitor';
  protocol: string;
  action: string;
  timeline: string;
  resources: string[];
  stakeholders: string[];
  indicators: string[];
  followUp: string;
}

interface UNEPAssessment {
  reportId: string;
  severity: string;
  environmentalImpact: number;
  socialVulnerability: number;
  economicRisk: number;
  decisions: UNEPDecision[];
  complianceLevel: 'full' | 'partial' | 'minimal';
  nextReview: Date;
}

export default function ReportsView({ className }: ReportsViewProps) {
  const { t } = useTranslationHook();
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [unepAssessment, setUnepAssessment] = useState<UNEPAssessment | null>(null);

  // Fetch reports data
  const { data: reports = [], isLoading, refetch } = useQuery<Report[]>({
    queryKey: ['/api/reports'],
    refetchInterval: 60000, // Auto-refresh every minute
  });

  // Generate sample report data when none exists
  useEffect(() => {
    if (!isLoading && reports.length === 0) {
      generateSampleReports();
    }
  }, [isLoading, reports.length]);

  const generateSampleReports = async () => {
    try {
      await fetch('/api/reports/generate-samples', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      refetch();
    } catch (error) {
      console.error('Failed to generate sample reports:', error);
    }
  };

  // Fetch UNEP assessment when a report is selected
  const fetchUnepAssessment = async (reportId: string) => {
    try {
      const response = await fetch(`/api/reports/${reportId}/unep-assessment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (response.ok) {
        const assessment = await response.json();
        setUnepAssessment(assessment);
      }
    } catch (error) {
      console.error('Failed to fetch UNEP assessment:', error);
    }
  };

  // Handle report selection
  const handleReportSelect = (report: Report) => {
    setSelectedReport(report);
    fetchUnepAssessment(report.id);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'extreme': return 'bg-red-500';
      case 'severe': return 'bg-orange-500';
      case 'moderate': return 'bg-yellow-500';
      case 'mild': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'extreme': 
      case 'severe': 
        return <TrendingDown className="w-4 h-4" />;
      case 'moderate': 
        return <AlertTriangle className="w-4 h-4" />;
      case 'mild': 
        return <TrendingUp className="w-4 h-4" />;
      default: 
        return <FileText className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-3 gap-6 h-full ${className}`}>
      {/* Reports List */}
      <div className="lg:col-span-1">
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
  Disaster Reports
            </CardTitle>
            <CardDescription>
Auto-generated reports • Updates every minute
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-16rem)]">
              <div className="space-y-2 p-4">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors hover:bg-accent ${
                      selectedReport?.id === report.id ? 'bg-accent border-primary' : ''
                    }`}
                    onClick={() => handleReportSelect(report)}
                    data-testid={`report-item-${report.id}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getSeverityIcon(report.severity)}
                        <h4 className="font-medium text-sm">{report.title}</h4>
                      </div>
                      <Badge 
                        variant="secondary" 
                        className={`${getSeverityColor(report.severity)} text-white text-xs`}
                      >
                        {report.severity}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                      <MapPin className="w-3 h-3" />
                      <span>{report.countyName}</span>
                      <Calendar className="w-3 h-3 ml-2" />
                      <span>{format(new Date(report.createdAt), 'MMM dd, HH:mm')}</span>
                    </div>
                    
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {report.summary}
                    </p>
                    
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-muted-foreground">
                        {report.dataPoints} data points
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {report.type}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Report Detail */}
      <div className="lg:col-span-2">
        <Card className="h-full">
          {selectedReport ? (
            <>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {getSeverityIcon(selectedReport.severity)}
                      {selectedReport.title}
                    </CardTitle>
                    <CardDescription className="mt-2">
                      <div className="flex items-center gap-4 text-sm">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {selectedReport.countyName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(selectedReport.createdAt), 'MMMM dd, yyyy HH:mm')}
                        </span>
                        <Badge 
                          variant="secondary" 
                          className={`${getSeverityColor(selectedReport.severity)} text-white`}
                        >
                          {selectedReport.severity}
                        </Badge>
                      </div>
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" data-testid="button-view-report">
                      <Eye className="w-4 h-4 mr-2" />
                      View
                    </Button>
                    <Button variant="outline" size="sm" data-testid="button-download-report">
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Tabs defaultValue="report" className="w-full">
                  <div className="px-6 pt-2">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="report" className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Report Details
                      </TabsTrigger>
                      <TabsTrigger value="unep" className="flex items-center gap-2">
                        <Shield className="w-4 h-4" />
                        UNEP Decisions
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="report" className="px-6 pb-6 mt-4">
                    <ScrollArea className="h-[calc(100vh-22rem)]">
                      <div className="space-y-6">
                        {/* Summary */}
                        <div>
                          <h3 className="font-semibold mb-2">Executive Summary</h3>
                          <p className="text-sm text-muted-foreground">{selectedReport.summary}</p>
                        </div>

                        {/* Key Findings */}
                        <div>
                          <h3 className="font-semibold mb-2">Key Findings</h3>
                          <ul className="space-y-2">
                            {selectedReport.findings.map((finding, index) => (
                              <li key={index} className="flex items-start gap-2 text-sm">
                                <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0" />
                                <span>{finding}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Recommendations */}
                        <div>
                          <h3 className="font-semibold mb-2">Recommendations</h3>
                          <ul className="space-y-2">
                            {selectedReport.recommendations.map((rec, index) => (
                              <li key={index} className="flex items-start gap-2 text-sm">
                                <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Data Analysis */}
                        <div>
                          <h3 className="font-semibold mb-2">Data Analysis</h3>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="p-3 bg-accent rounded-lg">
                              <div className="font-medium">Data Points Analyzed</div>
                              <div className="text-2xl font-bold text-primary">{selectedReport.dataPoints}</div>
                            </div>
                            <div className="p-3 bg-accent rounded-lg">
                              <div className="font-medium">Report Type</div>
                              <div className="text-lg font-semibold">{selectedReport.type}</div>
                            </div>
                          </div>
                        </div>

                        {/* Technical Details */}
                        {selectedReport.metadata && Object.keys(selectedReport.metadata).length > 0 && (
                          <div>
                            <h3 className="font-semibold mb-2">Technical Details</h3>
                            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                              <pre className="text-xs text-muted-foreground overflow-x-auto">
                                {JSON.stringify(selectedReport.metadata, null, 2)}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="unep" className="px-6 pb-6 mt-4">
                    <UNEPDecisionPanel assessment={unepAssessment} />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Select a report to view details</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}