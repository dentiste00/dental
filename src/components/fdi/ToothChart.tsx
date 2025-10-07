import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';
import { ToothDiagnosis } from '@/types/dental';

// Fonction pour obtenir les traitements uniques
export const getUniqueTreatments = (diagnoses: ToothDiagnosis[]): string[] => {
  return Array.from(
    new Set(diagnoses.flatMap(d => d.treatments || []).map(t => t.toLowerCase()))
  );
};

// Mapping des couleurs pour chaque type de traitement
export const TREATMENT_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'composite': { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' },
  'inlay/onlay': { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
  'couronne': { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-200' },
  'extraction': { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' },
  'détartrage': { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
  'surfaçage': { bg: 'bg-indigo-100', text: 'text-indigo-800', border: 'border-indigo-200' },
  'implant': { bg: 'bg-pink-100', text: 'text-pink-800', border: 'border-pink-200' },
  'prothèse': { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-200' },
  'traitement de canal': { bg: 'bg-cyan-100', text: 'text-cyan-800', border: 'border-cyan-200' },
  'blanchiment': { bg: 'bg-teal-100', text: 'text-teal-800', border: 'border-teal-200' },
  'parodontie': { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200' },
  'autre': { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-200' },
};

// Légende des traitements
export const TreatmentLegend = ({ treatments }: { treatments: string[] }) => {
  if (treatments.length === 0) return null;
  
  return (
    <div className="mt-6 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
      <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
        <Info className="h-4 w-4 text-blue-500" />
        Légende des traitements
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {treatments.map((treatment) => {
          const color = TREATMENT_COLORS[treatment] || TREATMENT_COLORS['autre'];
          return (
            <div key={treatment} className="flex items-center gap-2">
              <div className={`w-4 h-4 rounded-sm ${color.bg} ${color.border} border flex-shrink-0`}></div>
              <span className="text-sm text-gray-700 capitalize">{treatment}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ToothChartProps {
  teeth: string[];
  selectedTeeth: string[];
  onToothSelect: (tooth: string, isRightClick?: boolean, isNewDiagnosis?: boolean) => void;
  quadrantLabel: string;
  isTop?: boolean;
  diagnoses?: ToothDiagnosis[];
  absentTeeth?: string[];
  hideBadges?: boolean;
}

export const ToothChart = ({ 
  teeth, 
  selectedTeeth, 
  onToothSelect, 
  quadrantLabel,
  isTop = true,
  diagnoses = [],
  absentTeeth = [],
  hideBadges = false
}: ToothChartProps) => {
  const getToothDiagnosis = (toothNumber: string) => {
    return diagnoses.find(d => d.toothNumber === toothNumber);
  };

  const handleToothClick = (tooth: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (e.button === 2 || e.ctrlKey) {
      // Right click or Ctrl+Click
      onToothSelect(tooth, true);
    } else {
      onToothSelect(tooth, false);
    }
  };

    return (
    <div className="space-y-3">
      {!hideBadges && quadrantLabel && (
        <div className="text-center mb-2">
          <Badge className="mb-2 px-3 py-1">
            {quadrantLabel}
          </Badge>
        </div>
      )}
      <div className="flex gap-2 flex-wrap">
        {teeth.map((tooth) => {
          const diagnosis = getToothDiagnosis(tooth);
          const isAbsent = absentTeeth.includes(tooth);
          return (
            <div key={tooth} className="flex flex-col items-center gap-1">
              <div className="flex flex-col items-center">
                <div className="relative">
                  <button
                    onClick={(e: React.MouseEvent) => {
                      if (diagnosis) {
                        e.stopPropagation();
                        return;
                      }
                      handleToothClick(tooth, e);
                    }}
                    onContextMenu={(e: React.MouseEvent) => {
                      e.preventDefault();
                      onToothSelect(tooth, true);
                    }}
                    className={cn(
                      'relative w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all',
                      'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
                      selectedTeeth.includes(tooth) 
                        ? 'bg-blue-100 border-blue-500' 
                        : 'bg-white border-gray-300 hover:bg-gray-50',
                      isAbsent && 'opacity-70',
                      diagnosis && 'ring-2 ring-offset-1',
                      diagnosis?.diagnosis === 'Sain' ? 'ring-green-200' : 'ring-red-200'
                    )}
                  >
                    <span className="font-medium">{tooth}</span>
                    {isAbsent && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-full h-0.5 bg-red-500 transform rotate-45"></div>
                      </div>
                    )}
                    {diagnosis && (
                      <div 
                        className="absolute -bottom-1 -right-1 w-2 h-2 rounded-full"
                        style={{ backgroundColor: diagnosis.diagnosis === 'Sain' ? '#10B981' : '#EF4444' }}
                      />
                    )}
                  </button>
                </div>

                {diagnosis && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToothSelect(tooth, false, true);
                    }}
                    className="mt-1 text-xs text-blue-600 hover:text-blue-800 hover:underline focus:outline-none"
                  >
                    Nouveau diagnostic
                  </button>
                )}
              </div>
              {diagnosis && (
                <div className="flex flex-col items-center">
                  <div className="text-xs font-medium text-muted-foreground line-clamp-1 max-w-[60px] mb-1">
                    {diagnosis.diagnosis}
                  </div>
                  {diagnosis.treatments && diagnosis.treatments.length > 0 && (
                    <div className="flex flex-col gap-1 w-full items-center">
                      {diagnosis.treatments.map((treatment, idx) => {
                        const treatmentKey = treatment.toLowerCase();
                        const color = TREATMENT_COLORS[treatmentKey] || TREATMENT_COLORS['autre'];
                        return (
                          <TooltipProvider key={idx}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span 
                                  className={`w-full text-center text-[10px] px-1.5 py-0.5 rounded-md ${color.bg} ${color.text} ${color.border} border font-medium block`}
                                >
                                  {treatment}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs">
                                <p>Dent {tooth} - {diagnosis.diagnosis}</p>
                                <p className="font-medium">Traitement: {treatment}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ToothChart;
