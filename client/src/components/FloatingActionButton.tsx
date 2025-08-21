import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Map, BarChart3, FileText, Satellite, X } from 'lucide-react';

interface FloatingAction {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  color?: string;
}

interface FloatingActionButtonProps {
  actions: FloatingAction[];
  className?: string;
}

export default function FloatingActionButton({ actions, className }: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleOpen = () => setIsOpen(!isOpen);

  return (
    <div className={`fixed bottom-6 right-6 z-50 ${className}`}>
      {/* Action buttons */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-16 right-0 flex flex-col gap-3"
          >
            {actions.map((action, index) => (
              <motion.div
                key={index}
                initial={{ 
                  opacity: 0, 
                  scale: 0,
                  y: 20
                }}
                animate={{ 
                  opacity: 1, 
                  scale: 1,
                  y: 0
                }}
                exit={{ 
                  opacity: 0, 
                  scale: 0,
                  y: 20
                }}
                transition={{ 
                  delay: index * 0.05,
                  type: "spring",
                  stiffness: 500,
                  damping: 30
                }}
                className="flex items-center gap-3"
              >
                {/* Label */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 + 0.1 }}
                  className="bg-background border rounded-lg px-3 py-2 shadow-lg whitespace-nowrap"
                >
                  <span className="text-sm font-medium">{action.label}</span>
                </motion.div>
                
                {/* Button */}
                <Button
                  size="icon"
                  onClick={action.onClick}
                  className={`w-12 h-12 rounded-full shadow-lg hover:shadow-xl transition-shadow ${
                    action.color || 'bg-primary hover:bg-primary/90'
                  }`}
                  data-testid={`fab-${action.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <action.icon className="w-5 h-5" />
                </Button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main toggle button */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <Button
          size="icon"
          onClick={toggleOpen}
          className="w-16 h-16 rounded-full shadow-xl hover:shadow-2xl transition-all duration-200 bg-primary hover:bg-primary/90"
          data-testid="main-fab"
        >
          <motion.div
            animate={{ rotate: isOpen ? 45 : 0 }}
            transition={{ duration: 0.2 }}
          >
            {isOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Plus className="w-6 h-6" />
            )}
          </motion.div>
        </Button>
      </motion.div>
    </div>
  );
}