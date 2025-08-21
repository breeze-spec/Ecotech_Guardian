import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useTranslationHook } from '@/hooks/use-translation';
import { apiRequest } from '@/lib/queryClient';
import { Plus, FileText, Calendar, MapPin, TrendingDown, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { z } from 'zod';

interface Report {
  id: string;
  title: string;
  type: string;
  countyId: string;
  countyName: string;
  summary: string;
  severity: string;
  dataPoints: number;
  findings: string[];
  recommendations: string[];
  metadata?: any;
  createdAt: Date;
}

interface County {
  id: string;
  name: string;
}

const createReportSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  type: z.string().min(1, 'Type is required'),
  countyId: z.string().min(1, 'County is required'),
  countyName: z.string().min(1, 'County name is required'),
  summary: z.string().min(1, 'Summary is required'),
  severity: z.string().min(1, 'Severity is required'),
  dataPoints: z.number().min(1, 'At least 1 data point required'),
  findings: z.array(z.string()).min(1, 'At least one finding required'),
  recommendations: z.array(z.string()).min(1, 'At least one recommendation required'),
});

type CreateReportFormData = z.infer<typeof createReportSchema>;

interface ReportsManagerProps {
  className?: string;
}

export function ReportsManager({ className }: ReportsManagerProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [findingsInput, setFindingsInput] = useState('');
  const [recommendationsInput, setRecommendationsInput] = useState('');
  const queryClient = useQueryClient();
  const { t } = useTranslationHook();

  // Fetch reports
  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['/api/reports'],
  });

  // Fetch counties for dropdown
  const { data: counties = [] } = useQuery({
    queryKey: ['/api/counties'],
  });

  const form = useForm<CreateReportFormData>({
    resolver: zodResolver(createReportSchema),
    defaultValues: {
      title: '',
      type: 'drought_analysis',
      countyId: '',
      countyName: '',
      summary: '',
      severity: 'moderate',
      dataPoints: 1,
      findings: [],
      recommendations: [],
    },
  });

  // Create report mutation
  const createReportMutation = useMutation({
    mutationFn: async (reportData: CreateReportFormData) => {
      const response = await apiRequest('POST', '/api/reports', reportData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reports'] });
      setIsCreateDialogOpen(false);
      form.reset();
      setFindingsInput('');
      setRecommendationsInput('');
    },
  });

  const onSubmit = (data: CreateReportFormData) => {
    // Parse findings and recommendations from text input
    const findings = findingsInput.split('\n').filter(f => f.trim().length > 0);
    const recommendations = recommendationsInput.split('\n').filter(r => r.trim().length > 0);
    
    createReportMutation.mutate({
      ...data,
      findings,
      recommendations,
    });
  };

  // Update county name when county is selected
  const handleCountyChange = (countyId: string) => {
    const county = (counties as County[]).find((c: County) => c.id === countyId);
    if (county) {
      form.setValue('countyId', countyId);
      form.setValue('countyName', county.name);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'extreme': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'severe': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'drought_analysis': return <TrendingDown className="h-4 w-4" />;
      case 'flood_assessment': return <AlertTriangle className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {t('disaster_reports')}
          </h2>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2" data-testid="button-create-report">
              <Plus className="h-4 w-4" />
              {t('create_report')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t('create_new_report')}</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('report_title')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('enter_report_title')} {...field} data-testid="input-report-title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('report_type')}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-report-type">
                              <SelectValue placeholder={t('select_type')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="drought_analysis">Drought Analysis</SelectItem>
                            <SelectItem value="flood_assessment">Flood Assessment</SelectItem>
                            <SelectItem value="biomass_monitoring">Biomass Monitoring</SelectItem>
                            <SelectItem value="general_assessment">General Assessment</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="countyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('county')}</FormLabel>
                        <Select onValueChange={handleCountyChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-county">
                              <SelectValue placeholder={t('select_county')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {(counties as County[]).map((county: County) => (
                              <SelectItem key={county.id} value={county.id}>
                                {county.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="severity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('severity_level')}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-severity">
                              <SelectValue placeholder={t('select_severity')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="moderate">Moderate</SelectItem>
                            <SelectItem value="severe">Severe</SelectItem>
                            <SelectItem value="extreme">Extreme</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="dataPoints"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('data_points_analyzed')}</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1" 
                          placeholder="Number of data points" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                          data-testid="input-data-points"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="summary"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('executive_summary')}</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder={t('brief_summary_of_situation')} 
                          className="min-h-[80px]"
                          {...field}
                          data-testid="textarea-summary"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div>
                  <label className="text-sm font-medium">{t('key_findings')}</label>
                  <Textarea 
                    placeholder={t('enter_findings_one_per_line')}
                    value={findingsInput}
                    onChange={(e) => setFindingsInput(e.target.value)}
                    className="min-h-[100px] mt-2"
                    data-testid="textarea-findings"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">{t('recommendations')}</label>
                  <Textarea 
                    placeholder={t('enter_recommendations_one_per_line')}
                    value={recommendationsInput}
                    onChange={(e) => setRecommendationsInput(e.target.value)}
                    className="min-h-[100px] mt-2"
                    data-testid="textarea-recommendations"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    {t('cancel')}
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createReportMutation.isPending}
                    data-testid="button-submit-report"
                  >
                    {createReportMutation.isPending ? t('creating') : t('create_report')}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <ScrollArea className="flex-1 p-4">
        {isLoading ? (
          <div className="text-center py-8 text-gray-500">{t('loading_reports')}</div>
        ) : (reports as Report[]).length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t('no_reports_yet')}</p>
            <p className="text-sm mt-2">{t('create_first_report')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {(reports as Report[]).map((report: Report) => (
              <Card 
                key={report.id} 
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedReport(report)}
                data-testid={`card-report-${report.id}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(report.type)}
                      <CardTitle className="text-lg">{report.title}</CardTitle>
                    </div>
                    <Badge className={getSeverityColor(report.severity)}>
                      {report.severity}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {report.countyName}
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(report.createdAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      {report.dataPoints} data points
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="line-clamp-2">
                    {report.summary}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Report Detail Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedReport && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle className="flex items-center gap-2">
                    {getTypeIcon(selectedReport.type)}
                    {selectedReport.title}
                  </DialogTitle>
                  <Badge className={getSeverityColor(selectedReport.severity)}>
                    {selectedReport.severity}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {selectedReport.countyName}
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(selectedReport.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </DialogHeader>
              
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-2">{t('executive_summary')}</h3>
                  <p className="text-gray-700 dark:text-gray-300">{selectedReport.summary}</p>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">{t('key_findings')}</h3>
                  <ul className="space-y-1">
                    {selectedReport.findings.map((finding, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-blue-500 mt-1">•</span>
                        <span className="text-gray-700 dark:text-gray-300">{finding}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">{t('recommendations')}</h3>
                  <ul className="space-y-1">
                    {selectedReport.recommendations.map((recommendation, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-green-500 mt-1">•</span>
                        <span className="text-gray-700 dark:text-gray-300">{recommendation}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}