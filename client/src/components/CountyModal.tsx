import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslationHook } from '@/hooks/use-translation';
import { apiRequest } from '@/lib/queryClient';
import { X, FileText, AlertTriangle, Download, TrendingDown } from 'lucide-react';

interface County {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  population: number;
}

interface Alert {
  id: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  value?: string;
  unit?: string;
  createdAt: Date;
}

interface SatelliteData {
  id: string;
  dataType: string;
  value: number;
  unit: string;
  date: Date;
}

interface CountyModalProps {
  county: County | null;
  isOpen: boolean;
  onClose: () => void;
}

export function CountyModal({ county, isOpen, onClose }: CountyModalProps) {
  const { t, currentLanguage } = useTranslationHook();
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const queryClient = useQueryClient();

  // Fetch county alerts
  const { data: alerts = [] } = useQuery<Alert[]>({
    queryKey: ['/api/alerts/county', county?.id],
    enabled: !!county?.id
  });

  // Fetch satellite data
  const { data: satelliteData = [] } = useQuery<SatelliteData[]>({
    queryKey: ['/api/satellite', county?.id],
    enabled: !!county?.id
  });

  // Generate report mutation
  const generateReportMutation = useMutation({
    mutationFn: async () => {
      setIsGeneratingReport(true);
      const response = await apiRequest('POST', `/api/reports/generate/${county?.id}`, {
        language: currentLanguage
      });
      return response.json();
    },
    onSuccess: (data) => {
      // Handle report generation success
      console.log('Report generated:', data);
      // In a real app, you might download the report or show it in a new modal
    },
    onSettled: () => {
      setIsGeneratingReport(false);
    }
  });

  // Create alert mutation
  const createAlertMutation = useMutation({
    mutationFn: async (alertData: any) => {
      const response = await apiRequest('POST', '/api/alerts', alertData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/alerts/county', county?.id] });
    }
  });

  if (!county) return null;

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'extreme': return 'destructive';
      case 'high': return 'secondary';
      case 'moderate': return 'outline';
      case 'low': return 'default';
      default: return 'default';
    }
  };

  const getSeverityBgColor = (severity: string) => {
    switch (severity) {
      case 'extreme': return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
      case 'high': return 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800';
      case 'moderate': return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800';
      case 'low': return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
      default: return 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600';
    }
  };

  const activeAlerts = alerts.filter(alert => alert.severity);
  const highestSeverityAlert = activeAlerts.length > 0 
    ? activeAlerts.reduce((max, alert) => {
        const severityOrder = { extreme: 4, high: 3, moderate: 2, low: 1 };
        return severityOrder[alert.severity as keyof typeof severityOrder] > severityOrder[max.severity as keyof typeof severityOrder] 
          ? alert : max;
      })
    : null;

  const recentSatelliteData = satelliteData
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden" data-testid="modal-county-details">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center space-x-3">
            <span data-testid="text-county-name">{county.name}</span>
            {highestSeverityAlert && (
              <Badge variant={getSeverityColor(highestSeverityAlert.severity) as any}>
                {highestSeverityAlert.severity.charAt(0).toUpperCase() + highestSeverityAlert.severity.slice(1)} Risk
              </Badge>
            )}
          </DialogTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Population: {county.population.toLocaleString()} | 
            Coordinates: {county.coordinates.lat.toFixed(4)}°N, {county.coordinates.lng.toFixed(4)}°E
          </p>
          <DialogClose className="absolute right-4 top-4">
            <X className="h-4 w-4" />
          </DialogClose>
        </DialogHeader>

        <div className="overflow-y-auto max-h-[calc(90vh-140px)] p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Risk Overview */}
            <div className="space-y-4">
              {highestSeverityAlert ? (
                <Card className={getSeverityBgColor(highestSeverityAlert.severity)}>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3 mb-3">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      <h3 className="font-semibold text-lg">{highestSeverityAlert.title}</h3>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                      {highestSeverityAlert.description}
                    </p>
                    {highestSeverityAlert.value && (
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium">Value:</span>
                        <span className="font-mono text-lg font-bold">
                          {highestSeverityAlert.value} {highestSeverityAlert.unit}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-green-900 dark:text-green-100">No Active Alerts</h3>
                    <p className="text-sm text-green-700 dark:text-green-300">
                      Current conditions appear normal for {county.name} County.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Recent Satellite Data */}
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <TrendingDown className="w-4 h-4 mr-2" />
                    Recent Satellite Data
                  </h3>
                  <div className="space-y-3" data-testid="satellite-data-list">
                    {recentSatelliteData.length > 0 ? (
                      recentSatelliteData.map((data) => (
                        <div key={data.id} className="flex justify-between items-center py-2 border-b last:border-b-0">
                          <div>
                            <span className="text-sm font-medium capitalize">
                              {data.dataType.replace('_', ' ')}
                            </span>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {new Date(data.date).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-sm">
                              {data.value.toFixed(2)} {data.unit}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        No recent satellite data available
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Visualizations */}
            <div className="space-y-4">
              {/* Trend Chart Placeholder */}
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                    Risk Trend Analysis
                  </h3>
                  <div className="h-48 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <div className="text-center text-gray-500 dark:text-gray-400">
                      <TrendingDown className="w-8 h-8 mx-auto mb-2" />
                      <p className="text-sm">Risk trend visualization would appear here</p>
                      <p className="text-xs">Chart shows historical SPI and alert patterns</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Satellite Image */}
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                    Latest Satellite Imagery
                  </h3>
                  <div className="h-48 rounded-lg overflow-hidden">
                    <img 
                      src="https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200" 
                      alt={`Satellite view of ${county.name} County`}
                      className="w-full h-full object-cover"
                      data-testid="satellite-image"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* All Alerts */}
          {activeAlerts.length > 1 && (
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">All Active Alerts</h3>
                <div className="space-y-2">
                  {activeAlerts.map((alert) => (
                    <div key={alert.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{alert.title}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {new Date(alert.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <Badge variant={getSeverityColor(alert.severity) as any} className="ml-2">
                        {alert.severity}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button
              onClick={() => generateReportMutation.mutate()}
              disabled={isGeneratingReport}
              className="flex items-center space-x-2"
              data-testid="button-generate-report"
            >
              <FileText className="w-4 h-4" />
              <span>{isGeneratingReport ? 'Generating...' : t('generate_report')}</span>
            </Button>

            <Button
              variant="secondary"
              onClick={() => {
                createAlertMutation.mutate({
                  countyId: county.id,
                  type: 'manual',
                  severity: 'moderate',
                  title: `Alert for ${county.name}`,
                  description: 'Manual alert created from county modal'
                });
              }}
              className="flex items-center space-x-2"
              data-testid="button-create-alert"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>{t('create_alert')}</span>
            </Button>

            <Button
              variant="outline"
              className="flex items-center space-x-2"
              data-testid="button-export-data"
            >
              <Download className="w-4 h-4" />
              <span>{t('export_data')}</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
