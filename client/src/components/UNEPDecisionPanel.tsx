import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield, Users, Target, CheckCircle, AlertTriangle, TrendingUp, Eye } from 'lucide-react';
import { format } from 'date-fns';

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

interface UNEPDecisionPanelProps {
  assessment: UNEPAssessment | null;
}

export default function UNEPDecisionPanel({ assessment }: UNEPDecisionPanelProps) {
  if (!assessment) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>Loading UNEP protocol assessment...</p>
          <p className="text-xs mt-2">Analyzing environmental impact and generating decisions</p>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[calc(100vh-22rem)]">
      <div className="space-y-6">
        {/* Assessment Overview */}
        <div className="bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 p-4 rounded-lg border">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-600" />
            UNEP Protocol Assessment
          </h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-600 dark:text-gray-400">Environmental Impact:</span>
              <div className="mt-1">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-yellow-400 to-red-500 h-2 rounded-full"
                    style={{ width: `${(assessment.environmentalImpact * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500">
                  {Math.round(assessment.environmentalImpact * 100)}% severity
                </span>
              </div>
            </div>
            <div>
              <span className="font-medium text-gray-600 dark:text-gray-400">Social Vulnerability:</span>
              <div className="mt-1">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-orange-400 to-red-500 h-2 rounded-full"
                    style={{ width: `${(assessment.socialVulnerability * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500">
                  {Math.round(assessment.socialVulnerability * 100)}% risk
                </span>
              </div>
            </div>
            <div>
              <span className="font-medium text-gray-600 dark:text-gray-400">Economic Risk:</span>
              <div className="mt-1">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-blue-400 to-purple-500 h-2 rounded-full"
                    style={{ width: `${(assessment.economicRisk * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500">
                  {Math.round(assessment.economicRisk * 100)}% impact
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-between mt-4">
            <Badge 
              variant="outline" 
              className={
                assessment.complianceLevel === 'full' ? 'border-green-500 text-green-700' :
                assessment.complianceLevel === 'partial' ? 'border-yellow-500 text-yellow-700' :
                'border-red-500 text-red-700'
              }
            >
              {assessment.complianceLevel.charAt(0).toUpperCase() + assessment.complianceLevel.slice(1)} Compliance
            </Badge>
            <span className="text-xs text-gray-500">
              Next Review: {format(new Date(assessment.nextReview), 'MMM dd, yyyy')}
            </span>
          </div>
        </div>

        {/* Protocol Decisions */}
        <div className="space-y-4">
          <h3 className="font-semibold">Protocol-Based Decisions</h3>
          {assessment.decisions.map((decision, index) => (
            <Card key={index} className="border-l-4 border-l-blue-500">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      {decision.priority === 'immediate' && <AlertTriangle className="w-4 h-4 text-red-500" />}
                      {decision.priority === 'urgent' && <TrendingUp className="w-4 h-4 text-orange-500" />}
                      {decision.priority === 'moderate' && <Target className="w-4 h-4 text-yellow-500" />}
                      {decision.priority === 'monitor' && <Eye className="w-4 h-4 text-blue-500" />}
                      {decision.protocol}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Timeline: {decision.timeline}
                    </CardDescription>
                  </div>
                  <Badge 
                    variant={
                      decision.priority === 'immediate' ? 'destructive' :
                      decision.priority === 'urgent' ? 'default' :
                      decision.priority === 'moderate' ? 'secondary' :
                      'outline'
                    }
                    className="text-xs"
                  >
                    {decision.priority}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-sm mb-2">Action Required</h4>
                    <p className="text-sm text-muted-foreground">{decision.action}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Key Stakeholders
                      </h4>
                      <ul className="space-y-1">
                        {decision.stakeholders.slice(0, 3).map((stakeholder, idx) => (
                          <li key={idx} className="text-xs text-muted-foreground flex items-center gap-2">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            {stakeholder}
                          </li>
                        ))}
                        {decision.stakeholders.length > 3 && (
                          <li className="text-xs text-muted-foreground">
                            +{decision.stakeholders.length - 3} more stakeholders
                          </li>
                        )}
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                        <Target className="w-4 h-4" />
                        Success Indicators
                      </h4>
                      <ul className="space-y-1">
                        {decision.indicators.slice(0, 3).map((indicator, idx) => (
                          <li key={idx} className="text-xs text-muted-foreground flex items-center gap-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                            {indicator}
                          </li>
                        ))}
                        {decision.indicators.length > 3 && (
                          <li className="text-xs text-muted-foreground">
                            +{decision.indicators.length - 3} more indicators
                          </li>
                        )}
                      </ul>
                    </div>
                  </div>

                  <div className="bg-muted p-3 rounded-lg">
                    <h4 className="font-medium text-sm mb-1">Follow-up Protocol</h4>
                    <p className="text-xs text-muted-foreground">{decision.followUp}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </ScrollArea>
  );
}