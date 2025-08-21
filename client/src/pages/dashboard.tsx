import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslationHook } from '@/hooks/use-translation';
import { VoiceCommand } from '@/components/VoiceCommand';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ReportsManager } from '@/components/ReportsManager';
import { InteractiveMap } from '@/components/InteractiveMap';
import ReportsView from '@/components/ReportsView';
import { ThemeToggle } from '@/components/ThemeToggle';
import InteractiveGlobe from '@/components/InteractiveGlobe';
import FloatingActionButton from '@/components/FloatingActionButton';
import { CountyModal } from '@/components/CountyModal';
import { 
  Satellite, 
  Bell, 
  Moon, 
  Sun, 
  Menu,
  TrendingUp,
  AlertTriangle,
  Activity,
  Database,
  Wifi,
  WifiOff,
  Map,
  BarChart3,
  FileText,
  Globe
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface County {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  population: number;
}

interface Alert {
  id: string;
  countyId: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  value?: string;
  unit?: string;
  createdAt: Date;
  isActive: boolean;
}

interface DataSource {
  id: string;
  name: string;
  status: 'live' | 'offline' | 'delayed';
  enabled: boolean;
}

export default function Dashboard() {
  const { t, changeLanguage, currentLanguage } = useTranslationHook();
  const queryClient = useQueryClient();

  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [selectedCounty, setSelectedCounty] = useState<County | null>(null);
  const [isCountyModalOpen, setIsCountyModalOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState('overview');
  const [rightPanelTab, setRightPanelTab] = useState('reports');
  const [chatSessionId] = useState('dashboard-session');
  const [isConnected, setIsConnected] = useState(false);

  const [dataSources, setDataSources] = useState<DataSource[]>([
    { id: 'chirps', name: 'CHIRPS Rainfall', status: 'live', enabled: true },
    { id: 'sentinel1', name: 'Sentinel-1 SAR', status: 'live', enabled: true },
    { id: 'sentinel2', name: 'Sentinel-2 Optical', status: 'live', enabled: true },
    { id: 'biomass', name: 'ESA Biomass', status: 'delayed', enabled: false }
  ]);

  const [riskFilters, setRiskFilters] = useState({
    extreme: true,
    high: true,
    moderate: false,
    low: false
  });

  // WebSocket connection for real-time updates with reconnection logic
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;
    
    const connect = () => {
      if (ws?.readyState === WebSocket.OPEN) return; // Already connected
      
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      
      try {
        ws = new WebSocket(wsUrl);
        
        ws.onopen = () => {
          setIsConnected(true);
          reconnectAttempts = 0;
          console.log('WebSocket connected');
        };
        
        ws.onclose = (event) => {
          setIsConnected(false);
          console.log('WebSocket disconnected');
          
          // Only attempt reconnection if not manually closed
          if (!event.wasClean && reconnectAttempts < maxReconnectAttempts) {
            reconnectAttempts++;
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000); // Exponential backoff, max 30s
            console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttempts})`);
            reconnectTimeout = setTimeout(connect, delay);
          }
        };
        
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            if (data.type === 'new_alert') {
              // Invalidate alerts cache to refetch
              queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
              console.log('New alert received, refreshing alerts');
            } else if (data.type === 'data_update') {
              // Refresh satellite data and alerts
              queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
              console.log('Data update received');
            }
          } catch (error) {
            console.error('WebSocket message error:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
        };
        
      } catch (error) {
        console.error('WebSocket connection error:', error);
        setIsConnected(false);
      }
    };
    
    connect();

    return () => {
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      if (ws) {
        ws.close(1000); // Normal closure
      }
    };
  }, []);

  // Fetch counties (static data, rarely changes)
  const { data: counties = [], isLoading: countiesLoading } = useQuery<County[]>({
    queryKey: ['/api/counties', { lang: currentLanguage }],
    staleTime: 1000 * 60 * 30, // 30 minutes - counties rarely change
    refetchOnWindowFocus: false
  });

  // Fetch active alerts (updates via WebSocket, less frequent polling)
  const { data: alerts = [], isLoading: alertsLoading } = useQuery<Alert[]>({
    queryKey: ['/api/alerts', { lang: currentLanguage }],
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchInterval: 1000 * 60 * 10, // 10 minutes instead of 1 minute
    refetchOnWindowFocus: false
  });



  const handleVoiceCommand = (command: string) => {
    console.log('Voice command received:', command);
    // Here you would process the voice command
    // For example, parse commands like "Show drought conditions in Turkana"
  };

  const handleCountyClick = (county: County) => {
    setSelectedCounty(county);
    setIsCountyModalOpen(true);
  };

  const closeCountyModal = () => {
    setIsCountyModalOpen(false);
    setSelectedCounty(null);
  };

  const toggleDataSource = (id: string) => {
    setDataSources(prev => 
      prev.map(source => 
        source.id === id 
          ? { ...source, enabled: !source.enabled }
          : source
      )
    );
  };

  const toggleRiskFilter = (risk: keyof typeof riskFilters) => {
    setRiskFilters(prev => ({
      ...prev,
      [risk]: !prev[risk]
    }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live': return 'bg-green-500';
      case 'delayed': return 'bg-blue-400';
      case 'offline': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'extreme': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'moderate': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const activeAlerts = alerts.filter(alert => alert.isActive);
  const notificationCount = activeAlerts.length;

  return (
    <div className="bg-gray-50 dark:bg-gray-900 font-sans transition-colors duration-200 min-h-screen">
      {/* Top Navigation Bar */}
      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Satellite className="text-white text-lg" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white" data-testid="text-app-title">
                {t('kenya_disaster_monitor')}
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t('real_time_dashboard')}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-4">
            {/* Connection Status */}
            <div className="flex items-center space-x-2">
              {isConnected ? (
                <Wifi className="w-4 h-4 text-green-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" />
              )}
              <span className="text-xs text-gray-600 dark:text-gray-400">
                {isConnected ? 'Connected' : 'Offline'}
              </span>
            </div>

            {/* Language Selector */}
            <LanguageSelector />

            {/* Voice Command Toggle */}
            <Button
              onClick={() => setIsVoiceActive(!isVoiceActive)}
              variant={isVoiceActive ? "destructive" : "default"}
              className="flex items-center space-x-2"
              data-testid="button-voice-toggle"
            >
              <span className="hidden sm:inline">{t('voice')}</span>
            </Button>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Notifications */}
            <div className="relative">
              <Button variant="ghost" size="icon" data-testid="button-notifications">
                <Bell className="h-4 w-4" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {notificationCount}
                  </span>
                )}
              </Button>
            </div>

            {/* User Avatar */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-semibold">JW</span>
              </div>
              <span className="text-sm text-gray-700 dark:text-gray-300 hidden md:inline">
                Dr. Jane Wanjiku
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* Voice Command Interface */}
      {isVoiceActive && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border-b border-orange-200 dark:border-orange-800 p-4">
          <VoiceCommand onCommand={handleVoiceCommand} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex h-[calc(100vh-80px)]">
        {/* Left Sidebar */}
        <aside className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
          {/* Sidebar Tabs */}
          <Tabs value={sidebarTab} onValueChange={setSidebarTab} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview" className="text-xs" data-testid="tab-overview">
                {t('overview')}
              </TabsTrigger>
              <TabsTrigger value="analytics" className="text-xs" data-testid="tab-analytics">
                {t('analytics')}
              </TabsTrigger>
              <TabsTrigger value="reports" className="text-xs" data-testid="tab-reports">
                {t('reports')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="flex-1 overflow-hidden">
              <div className="p-4 space-y-6 h-full overflow-y-auto">
                {/* Active Alerts */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                    {t('active_alerts')}
                  </h3>
                  <div className="space-y-2" data-testid="alerts-list">
                    {alertsLoading ? (
                      <div className="animate-pulse space-y-2">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                        ))}
                      </div>
                    ) : activeAlerts.length > 0 ? (
                      activeAlerts.slice(0, 5).map((alert) => (
                        <Card key={alert.id} className={cn(
                          "p-3 border",
                          alert.severity === 'extreme' && "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20",
                          alert.severity === 'high' && "border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20",
                          alert.severity === 'moderate' && "border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/20"
                        )}>
                          <div className="flex items-start space-x-3">
                            <div className={cn("w-3 h-3 rounded-full mt-1 flex-shrink-0", getSeverityColor(alert.severity))}></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">{alert.title}</p>
                              <p className="text-xs text-gray-600 dark:text-gray-400">{alert.description}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                {new Date(alert.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </Card>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No active alerts</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Data Sources */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                    {t('data_sources')}
                  </h3>
                  <div className="space-y-3">
                    {dataSources.map((source) => (
                      <div key={source.id} className="flex items-center justify-between">
                        <label className="flex items-center space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={source.enabled}
                            onChange={() => toggleDataSource(source.id)}
                            className="rounded border-gray-300 text-primary focus:ring-primary"
                            data-testid={`checkbox-${source.id}`}
                          />
                          <div className="flex items-center space-x-2">
                            <div className={cn("w-3 h-3 rounded-full", getStatusColor(source.status))}></div>
                            <span className="text-sm text-gray-700 dark:text-gray-300">{source.name}</span>
                          </div>
                        </label>
                        <Badge variant={source.status === 'live' ? 'default' : 'secondary'} className="text-xs">
                          {source.status.toUpperCase()}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Time Range Selector */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Time Range</h4>
                  <Select defaultValue="30days">
                    <SelectTrigger className="w-full" data-testid="select-time-range">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30days">Last 30 days</SelectItem>
                      <SelectItem value="90days">Last 90 days</SelectItem>
                      <SelectItem value="6months">Last 6 months</SelectItem>
                      <SelectItem value="1year">Last year</SelectItem>
                      <SelectItem value="custom">Custom range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Risk Level Filters */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">{t('risk_levels')}</h4>
                  <div className="space-y-2">
                    {Object.entries(riskFilters).map(([risk, enabled]) => (
                      <label key={risk} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={() => toggleRiskFilter(risk as keyof typeof riskFilters)}
                          className="rounded border-gray-300 text-primary focus:ring-primary"
                          data-testid={`checkbox-risk-${risk}`}
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                          {t(`${risk}_risk`)}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* NDMA Integration Status */}
                <Card className="p-3 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                  <div className="flex items-center space-x-2 mb-2">
                    <Database className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-medium text-blue-900 dark:text-blue-100">NDMA Integration</span>
                  </div>
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    Connected to National Drought Management Authority
                  </p>
                  <div className="flex items-center space-x-1 mt-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-xs text-blue-600 dark:text-blue-400">Sync active</span>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="analytics" className="flex-1 p-4">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Analytics Dashboard</h3>
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm">Advanced analytics and trends would appear here</p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="reports" className="flex-1 overflow-hidden">
              <ReportsView className="h-full p-4" />
            </TabsContent>
          </Tabs>
        </aside>

        {/* Map Area */}
        <div className="flex-1 relative">
          <InteractiveMap 
            onCountyClick={handleCountyClick}
            className="w-full h-full"
          />
        </div>

        {/* Right Panel */}
        <div className="w-96 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
          <Tabs value={rightPanelTab} onValueChange={setRightPanelTab} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="reports" className="text-xs" data-testid="tab-reports">
                {t('reports')}
              </TabsTrigger>
              <TabsTrigger value="details" className="text-xs" data-testid="tab-details">
                {t('details')}
              </TabsTrigger>
              <TabsTrigger value="export" className="text-xs" data-testid="tab-export">
                {t('export')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="reports" className="flex-1 overflow-hidden">
              <ReportsManager className="h-full" />
            </TabsContent>

            <TabsContent value="details" className="flex-1 p-4 overflow-y-auto">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Data Details</h3>
                {selectedCounty ? (
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">{selectedCounty.name}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Population: {selectedCounty.population.toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Coordinates: {selectedCounty.coordinates.lat.toFixed(4)}°N, {selectedCounty.coordinates.lng.toFixed(4)}°E
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Select a county on the map to view details
                  </p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="export" className="flex-1 p-4">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Export Options</h3>
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p className="text-sm">Export functionality would appear here</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* County Details Modal */}
      <CountyModal
        county={selectedCounty}
        isOpen={isCountyModalOpen}
        onClose={closeCountyModal}
      />

      {/* Floating Action Button */}
      <FloatingActionButton
        actions={[
          {
            icon: Map,
            label: 'Interactive Map',
            onClick: () => setSidebarTab('overview'),
          },
          {
            icon: BarChart3,
            label: 'Analytics',
            onClick: () => setSidebarTab('analytics'),
          },
          {
            icon: FileText,
            label: 'Generate Report',
            onClick: () => setSidebarTab('reports'),
          },
          {
            icon: Globe,
            label: '3D View',
            onClick: () => {
              // Toggle between map and 3D view
              console.log('Switch to 3D view');
            },
            color: 'bg-blue-600 hover:bg-blue-700',
          },
        ]}
      />
    </div>
  );
}
