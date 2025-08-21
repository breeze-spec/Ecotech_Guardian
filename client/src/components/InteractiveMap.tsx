import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTranslationHook } from '@/hooks/use-translation';
import { Plus, Minus, Home, Layers } from 'lucide-react';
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
  value?: string;
  createdAt: Date;
}

interface MapLayer {
  id: string;
  name: string;
  enabled: boolean;
  color: string;
}

interface InteractiveMapProps {
  onCountyClick?: (county: County) => void;
  className?: string;
}

export function InteractiveMap({ onCountyClick, className }: InteractiveMapProps) {
  const { t } = useTranslationHook();
  const [selectedCounty, setSelectedCounty] = useState<string | null>(null);
  const [mapLayers, setMapLayers] = useState<MapLayer[]>([
    { id: 'counties', name: 'Counties', enabled: true, color: 'blue' },
    { id: 'rainfall', name: 'Rainfall', enabled: true, color: 'blue' },
    { id: 'vegetation', name: 'Vegetation', enabled: false, color: 'green' },
    { id: 'biomass', name: 'Biomass', enabled: false, color: 'brown' }
  ]);
  const [coordinates, setCoordinates] = useState({ lat: -1.2921, lng: 36.8219 });

  // Fetch counties
  const { data: counties = [] } = useQuery<County[]>({
    queryKey: ['/api/counties']
  });

  // Fetch active alerts
  const { data: alerts = [] } = useQuery<Alert[]>({
    queryKey: ['/api/alerts']
  });

  // Simulate coordinate updates
  useEffect(() => {
    const interval = setInterval(() => {
      setCoordinates(prev => ({
        lat: prev.lat + (Math.random() - 0.5) * 0.001,
        lng: prev.lng + (Math.random() - 0.5) * 0.001
      }));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleCountyClick = (county: County) => {
    setSelectedCounty(county.id);
    if (onCountyClick) {
      onCountyClick(county);
    }
  };

  const toggleLayer = (layerId: string) => {
    setMapLayers(prev => 
      prev.map(layer => 
        layer.id === layerId 
          ? { ...layer, enabled: !layer.enabled }
          : layer
      )
    );
  };

  const getSeverityColor = (severity: string): string => {
    switch (severity) {
      case 'extreme': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'moderate': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getSeveritySize = (severity: string): string => {
    switch (severity) {
      case 'extreme': return 'w-6 h-6';
      case 'high': return 'w-5 h-5';
      case 'moderate': return 'w-4 h-4';
      case 'low': return 'w-3 h-3';
      default: return 'w-4 h-4';
    }
  };

  const getCountyAlerts = (countyId: string) => {
    return alerts.filter(alert => alert.countyId === countyId && alert.severity);
  };

  return (
    <div className={cn("relative w-full h-full", className)}>
      {/* Map Controls */}
      <div className="absolute top-4 left-4 z-10 space-y-2">
        {/* Layer Controls */}
        <Card className="p-3">
          <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
            <Layers className="w-3 h-3 mr-1" />
            {t('map_layers')}
          </h4>
          <div className="space-y-1">
            {mapLayers.map((layer) => (
              <label key={layer.id} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={layer.enabled}
                  onChange={() => toggleLayer(layer.id)}
                  className="rounded text-primary focus:ring-primary text-xs"
                  data-testid={`checkbox-layer-${layer.id}`}
                />
                <span className="text-xs text-gray-700 dark:text-gray-300">
                  {layer.name}
                </span>
              </label>
            ))}
          </div>
        </Card>

        {/* Zoom Controls */}
        <Card className="p-2">
          <div className="flex flex-col space-y-1">
            <Button 
              size="sm" 
              variant="ghost" 
              className="p-2 h-8 w-8"
              data-testid="button-zoom-in"
            >
              <Plus className="w-4 h-4" />
            </Button>
            <Button 
              size="sm" 
              variant="ghost" 
              className="p-2 h-8 w-8"
              data-testid="button-zoom-out"
            >
              <Minus className="w-4 h-4" />
            </Button>
            <Button 
              size="sm" 
              variant="ghost" 
              className="p-2 h-8 w-8"
              data-testid="button-reset-view"
            >
              <Home className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-10">
        <Card className="p-3">
          <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
            {t('risk_levels')}
          </h4>
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded"></div>
              <span className="text-xs text-gray-700 dark:text-gray-300">
                {t('extreme_risk')}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-orange-500 rounded"></div>
              <span className="text-xs text-gray-700 dark:text-gray-300">
                {t('high_risk')}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-yellow-500 rounded"></div>
              <span className="text-xs text-gray-700 dark:text-gray-300">
                {t('moderate_risk')}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded"></div>
              <span className="text-xs text-gray-700 dark:text-gray-300">
                {t('low_risk')}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Map Container */}
      <div className="w-full h-full relative overflow-hidden rounded-lg">
        {/* Base Map Image */}
        <img 
          src="https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&h=1080" 
          alt="Kenya satellite view" 
          className="w-full h-full object-cover"
          data-testid="map-base-image"
        />
        
        {/* County Overlay */}
        <div className="absolute inset-0" data-testid="map-overlay">
          {counties.map((county) => {
            const countyAlerts = getCountyAlerts(county.id);
            const highestSeverity = countyAlerts.length > 0 
              ? countyAlerts.reduce((max, alert) => {
                const severityOrder = { extreme: 4, high: 3, moderate: 2, low: 1 };
                return severityOrder[alert.severity as keyof typeof severityOrder] > severityOrder[max.severity as keyof typeof severityOrder] 
                  ? alert : max;
              }).severity
              : 'low';

            // Position calculation (simplified - in real app, use proper map projection)
            const position = getCountyPosition(county.id);
            
            return (
              <div
                key={county.id}
                className={cn(
                  "absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group",
                  position
                )}
                onClick={() => handleCountyClick(county)}
                data-testid={`county-marker-${county.id}`}
              >
                <div className={cn(
                  "rounded-full border-2 border-white shadow-lg",
                  getSeverityColor(highestSeverity),
                  getSeveritySize(highestSeverity),
                  highestSeverity === 'extreme' && "animate-pulse",
                  selectedCounty === county.id && "ring-4 ring-blue-300"
                )} />
                
                {/* County Tooltip */}
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 bg-white dark:bg-gray-800 px-3 py-2 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20">
                  <p className="font-semibold text-sm">{county.name}</p>
                  {countyAlerts.length > 0 && (
                    <div className="mt-1">
                      <Badge variant={highestSeverity === 'extreme' ? 'destructive' : 'secondary'} className="text-xs">
                        {highestSeverity.charAt(0).toUpperCase() + highestSeverity.slice(1)} Risk
                      </Badge>
                    </div>
                  )}
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Pop: {(county.population / 1000).toFixed(0)}k
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Coordinates Display */}
      <div className="absolute bottom-4 right-4 bg-black/70 text-white px-3 py-1 rounded text-xs font-mono">
        <span data-testid="map-coordinates">
          {coordinates.lng.toFixed(4)}°E, {coordinates.lat.toFixed(4)}°N
        </span>
      </div>
    </div>
  );
}

// Simplified county positioning (in real app, use proper map projection)
function getCountyPosition(countyId: string): string {
  const positions: Record<string, string> = {
    'turkana': 'top-24 left-32',
    'marsabit': 'top-32 left-80', 
    'nairobi': 'top-96 left-80',
    'mombasa': 'bottom-32 right-20'
  };
  
  return positions[countyId] || 'top-1/2 left-1/2';
}
