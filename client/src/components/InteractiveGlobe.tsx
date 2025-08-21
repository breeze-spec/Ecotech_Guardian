import { motion } from 'framer-motion';

interface CountyData {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  severity: string;
  population: number;
}

interface InteractiveGlobeProps {
  counties: CountyData[];
  onCountyClick?: (county: CountyData) => void;
  className?: string;
}

// Simplified interactive visualization using CSS
function CountyMarker({ county, onClick }: { county: CountyData; onClick?: (county: CountyData) => void }) {
  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'extreme': return 'bg-red-600';
      case 'severe': return 'bg-orange-600';
      case 'high': return 'bg-yellow-500';
      case 'moderate': return 'bg-yellow-400';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <motion.div
      className={`absolute cursor-pointer ${getSeverityColor(county.severity)} rounded-full shadow-lg hover:shadow-xl transform-gpu`}
      style={{
        width: '12px',
        height: '12px',
        left: `${((county.coordinates.lng + 180) / 360) * 100}%`,
        top: `${((90 - county.coordinates.lat) / 180) * 100}%`,
      }}
      onClick={() => onClick?.(county)}
      whileHover={{ scale: 1.5, z: 10 }}
      whileTap={{ scale: 0.9 }}
      animate={{
        scale: [1, 1.2, 1],
        opacity: [0.8, 1, 0.8],
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut"
      }}
      data-testid={`county-marker-${county.id}`}
    >
      {/* Tooltip */}
      <motion.div
        className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-background/90 backdrop-blur-sm border rounded px-2 py-1 text-xs font-medium whitespace-nowrap shadow-lg opacity-0 pointer-events-none"
        whileHover={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
      >
        {county.name}
        <div className="text-xs text-muted-foreground">
          {county.severity} severity
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function InteractiveGlobe({ counties, onCountyClick, className }: InteractiveGlobeProps) {
  return (
    <motion.div 
      className={`relative overflow-hidden rounded-lg ${className}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
    >
      {/* World Map Background */}
      <div className="relative w-full h-full bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/30">
        {/* Animated grid overlay */}
        <motion.div
          className="absolute inset-0 bg-grid-small-black/[0.2] dark:bg-grid-small-white/[0.2]"
          animate={{
            backgroundPosition: ['0px 0px', '20px 20px'],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
        />
        
        {/* Interactive county markers */}
        <div className="absolute inset-0">
          {counties.map((county) => (
            <CountyMarker
              key={county.id}
              county={county}
              onClick={onCountyClick}
            />
          ))}
        </div>
        
        {/* Floating particles for atmosphere effect */}
        <div className="absolute inset-0 pointer-events-none">
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-blue-400/30 rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [-20, -40, -20],
                opacity: [0.3, 0.7, 0.3],
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 3 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 2,
                ease: "easeInOut"
              }}
            />
          ))}
        </div>
      </div>
      
      {/* Legend */}
      <motion.div 
        className="absolute bottom-4 left-4 bg-background/90 backdrop-blur-sm border rounded-lg p-3 shadow-lg"
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.6 }}
      >
        <h4 className="font-semibold text-sm mb-2">Drought Severity</h4>
        <div className="space-y-1">
          {[
            { level: 'Extreme', color: 'bg-red-600' },
            { level: 'Severe', color: 'bg-orange-600' },
            { level: 'High', color: 'bg-yellow-500' },
            { level: 'Moderate', color: 'bg-yellow-400' },
            { level: 'Low', color: 'bg-green-500' }
          ].map(({ level, color }) => (
            <motion.div 
              key={level} 
              className="flex items-center gap-2 text-xs"
              whileHover={{ x: 2 }}
              transition={{ duration: 0.2 }}
            >
              <div className={`w-3 h-3 rounded-full ${color}`} />
              <span>{level}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Interactive hint */}
      <motion.div 
        className="absolute top-4 right-4 bg-background/90 backdrop-blur-sm border rounded-lg p-2 shadow-lg"
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.7, duration: 0.6 }}
      >
        <p className="text-xs text-muted-foreground">
          🎯 Click markers for details
        </p>
      </motion.div>

      {/* Pulsing data indicator */}
      <motion.div
        className="absolute top-4 left-4 flex items-center gap-2 bg-green-500/20 border border-green-500/30 rounded-lg px-3 py-1"
        animate={{
          scale: [1, 1.05, 1],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      >
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
        <span className="text-xs font-medium text-green-700 dark:text-green-300">
          Live Data
        </span>
      </motion.div>
    </motion.div>
  );
}