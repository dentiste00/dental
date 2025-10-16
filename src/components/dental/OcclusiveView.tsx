import { cn } from '@/lib/utils';
import { ToothDiagnosis } from '@/types/dental';

interface OcclusiveViewProps {
  diagnoses?: ToothDiagnosis[];
  absentTeeth?: string[];
  selectedTeeth?: string[];
  onToothSelect?: (tooth: string) => void;
  onToothRightClick?: (tooth: string) => void;
  showBabyTeeth?: boolean;
  globalLabel?: string;
  globalLabels?: string[]; // Permet d'afficher plusieurs traitements globaux
}

// Palette de couleurs selon spécifications
const COLORS = {
  active: '#246BFD',
  inactive: '#D9DEE7',
  text: '#0A2239',
  border: '#C6CBD6',
  babyBg: '#E9F1FF',
  babyBorder: '#246BFD',
  white: '#FFFFFF',
};

export const OcclusiveView = ({
  diagnoses = [],
  absentTeeth = [],
  selectedTeeth = [],
  onToothSelect,
  onToothRightClick,
  showBabyTeeth = true,
  globalLabel,
  globalLabels = [],
}: OcclusiveViewProps) => {
  // Dents permanentes FDI
  const maxillaryTeeth = [
    '18', '17', '16', '15', '14', '13', '12', '11', // Quadrant 1 (droite)
    '21', '22', '23', '24', '25', '26', '27', '28', // Quadrant 2 (gauche)
  ];
  
  const mandibularTeeth = [
    '38', '37', '36', '35', '34', '33', '32', '31', // Quadrant 3 (gauche)
    '41', '42', '43', '44', '45', '46', '47', '48', // Quadrant 4 (droite)
    
  ];

  // Dents de lait FDI
  const maxillaryBabyTeeth = [
    '55', '54', '53', '52', '51', // Quadrant 5 (droite)
    '61', '62', '63', '64', '65', // Quadrant 6 (gauche)
  ];
  
  const mandibularBabyTeeth = [
    '75', '74', '73', '72', '71', // Quadrant 7 (gauche)
    '81', '82', '83', '84', '85', // Quadrant 8 (droite)
    
    
  ];

  // Vérifier si une dent a un traitement
  const hasTreatment = (toothNumber: string) => {
    return diagnoses.some(d => d.toothNumber === toothNumber);
  };

  // Vérifier si une dent est de lait
  const isBabyTooth = (toothNumber: string) => {
    return [...maxillaryBabyTeeth, ...mandibularBabyTeeth].includes(toothNumber);
  };

  // Calculer les points le long d'un arc en forme de U (comme un arc dentaire naturel)
  const calculateBezierArc = (count: number, isUpper: boolean, isBaby: boolean = false) => {
    const points: { x: number; y: number }[] = [];
    
    // Paramètres de l'arc en forme de U profond
    const centerX = 550; // Centre du SVG
    
    // Paramètres ajustés pour un arc en U plus prononcé
    let radiusX: number, radiusY: number, centerY: number, startAngle: number, endAngle: number;
    
    if (isBaby) {
      // Dents de lait - arc INTÉRIEUR avec maximum d'espacement
      radiusX = 140;
      radiusY = 100;
      if (isUpper) {
        // Maxillaire : arc avec maximum d'espacement
        centerY = 170;
        startAngle = 205;
        endAngle = 335;
      } else {
        // Mandibulaire : arc avec maximum d'espacement inversé
        centerY = 330;
        startAngle = 25;
        endAngle = 155;
      }
    } else {
      // Dents permanentes - ARC AVEC MAXIMUM D'ESPACEMENT
      radiusX = 300;
      radiusY = 220;
      if (isUpper) {
        // Maxillaire : arc avec maximum d'espacement
        centerY = 170;
        startAngle = 205;
        endAngle = 335;
      } else {
        // Mandibulaire : arc avec maximum d'espacement inversé
        centerY = 330;
        startAngle = 25;
        endAngle = 155;
      }
    }
    
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      
      // Interpolation angulaire pour créer un arc elliptique en U
      const angle = startAngle + (endAngle - startAngle) * t;
      const rad = (angle * Math.PI) / 180;
      
      // Position sur l'ellipse (forme de U naturelle)
      const x = centerX + radiusX * Math.cos(rad);
      const y = centerY + radiusY * Math.sin(rad);
      
      points.push({ x, y });
    }
    
    return points;
  };

  // Rendu d'une dent avec forme plus réaliste
  const renderToothPill = (toothNumber: string, x: number, y: number) => {
    const isSelected = selectedTeeth.includes(toothNumber);
    const isAbsent = absentTeeth.includes(toothNumber);
    const hasTreat = hasTreatment(toothNumber);
    const isBaby = isBabyTooth(toothNumber);
    
    // Déterminer le type de dent pour la forme
    const toothNum = parseInt(toothNumber);
    const lastDigit = toothNum % 10;
    const isMolar = lastDigit >= 6 && lastDigit <= 8; // Molaires
    const isPremolar = lastDigit >= 4 && lastDigit <= 5; // Prémolaires
    const isIncisor = lastDigit >= 1 && lastDigit <= 2; // Incisives
    
    const fillColor = isBaby 
      ? COLORS.babyBg 
      : isSelected || hasTreat 
        ? COLORS.active 
        : COLORS.white;
    
    const strokeColor = isBaby ? COLORS.babyBorder : COLORS.border;
    const textColor = isSelected || hasTreat ? COLORS.white : COLORS.text;
    
    // Dimensions variables selon le type de dent
    let width = 28;
    let height = 28;
    
    // Toutes les dents sont très grandes et rondes
    if (isMolar) {
      width = 48;
      height = 48;
    } else if (isPremolar) {
      width = 46;
      height = 46;
    } else if (isIncisor) {
      width = 44;
      height = 44;
    } else {
      width = 46; // canines
      height = 46;
    }
    
    if (isBaby) {
      width *= 0.8;
      height *= 0.8;
    }
    
    // Forme parfaitement ronde
    const rx = width / 2;
    
    return (
      <g
        key={toothNumber}
        onClick={() => onToothSelect?.(toothNumber)}
        onContextMenu={(e) => {
          e.preventDefault();
          onToothRightClick?.(toothNumber);
        }}
        style={{ cursor: 'pointer' }}
        className="tooth-pill"
      >
        {/* Forme de dent ronde */}
        <circle
          cx={x}
          cy={y}
          r={width / 2}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="2.5"
          opacity={isAbsent ? 0.3 : 1}
        />
        
        {/* Numéro FDI */}
        <text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          fill={textColor}
          fontSize={isBaby ? "11" : "14"}
          fontFamily="sans-serif"
          fontWeight="700"
        >
          {toothNumber}
        </text>
        
        {/* Indicateur de traitement (pastille bleue) */}
        {hasTreat && !isBaby && (
          <circle
            cx={x + width/2 - 6}
            cy={y - width/2 + 6}
            r="8"
            fill={COLORS.active}
            stroke={COLORS.white}
            strokeWidth="2.5"
          />
        )}
        
        {/* Croix pour dent absente */}
        {isAbsent && (
          <>
            <line
              x1={x - width/3}
              y1={y - width/3}
              x2={x + width/3}
              y2={y + width/3}
              stroke="#EF4444"
              strokeWidth="3"
            />
            <line
              x1={x + width/3}
              y1={y - width/3}
              x2={x - width/3}
              y2={y + width/3}
              stroke="#EF4444"
              strokeWidth="3"
            />
          </>
        )}
      </g>
    );
  };

  // Calculer les positions - s'assurer que les calculs sont corrects
  const maxillaryPoints = calculateBezierArc(maxillaryTeeth.length, true, false);
  const mandibularPoints = calculateBezierArc(mandibularTeeth.length, false, false);
  const maxillaryBabyPoints = showBabyTeeth ? calculateBezierArc(maxillaryBabyTeeth.length, true, true) : [];
  const mandibularBabyPoints = showBabyTeeth ? calculateBezierArc(mandibularBabyTeeth.length, false, true) : [];
  

  return (
    <div className="w-full flex flex-col items-center">
      {/* Légende en haut avec traitement global */}
      <div className="w-full max-w-4xl mb-4 flex justify-between items-start">
        {/* Traitements globaux à gauche - empilés verticalement */}
        <div className="flex flex-col gap-1">
          {/* Traitement global actuel */}
          {globalLabel && (
            <div 
              className="px-3 py-1 rounded-md text-sm font-medium border-2"
              style={{
                backgroundColor: 
                  globalLabel === 'Détartrage' ? '#EBF8FF' :
                  globalLabel === 'Blanchiment par gouttières' ? '#F3E8FF' :
                  globalLabel === 'Blanchiment' ? '#E0E7FF' :
                  globalLabel === 'Bague' ? '#FEF7CD' :
                  globalLabel === 'Bridge zircone' ? '#F0FDFA' :
                  globalLabel === 'Bridge' ? '#F0F9FF' :
                  globalLabel === 'Extraction' ? '#FEE2E2' :
                  globalLabel === 'Dévitalisation' ? '#F7FEE7' :
                  '#EBF4FF',
                borderColor:
                  globalLabel === 'Détartrage' ? '#0EA5E9' :
                  globalLabel === 'Blanchiment par gouttières' ? '#A855F7' :
                  globalLabel === 'Blanchiment' ? '#6366F1' :
                  globalLabel === 'Bague' ? '#EAB308' :
                  globalLabel === 'Bridge zircone' ? '#14B8A6' :
                  globalLabel === 'Bridge' ? '#06B6D4' :
                  globalLabel === 'Extraction' ? '#EF4444' :
                  globalLabel === 'Dévitalisation' ? '#65A30D' :
                  '#3B82F6',
                color:
                  globalLabel === 'Détartrage' ? '#0C4A6E' :
                  globalLabel === 'Blanchiment par gouttières' ? '#581C87' :
                  globalLabel === 'Blanchiment' ? '#312E81' :
                  globalLabel === 'Bague' ? '#A16207' :
                  globalLabel === 'Bridge zircone' ? '#0F766E' :
                  globalLabel === 'Bridge' ? '#164E63' :
                  globalLabel === 'Extraction' ? '#991B1B' :
                  globalLabel === 'Dévitalisation' ? '#365314' :
                  '#1E40AF'
              }}
            >
              {globalLabel}
            </div>
          )}
          
          {/* Autres traitements globaux */}
          {globalLabels.filter(label => label !== globalLabel).map((label, index) => (
            <div 
              key={index}
              className="px-2 py-1 rounded-md text-xs font-medium border opacity-70"
              style={{
                backgroundColor: 
                  label === 'Détartrage' ? '#EBF8FF' :
                  label === 'Blanchiment par gouttières' ? '#F3E8FF' :
                  label === 'Blanchiment' ? '#E0E7FF' :
                  label === 'Bague' ? '#FEF7CD' :
                  label === 'Bridge zircone' ? '#F0FDFA' :
                  label === 'Bridge' ? '#F0F9FF' :
                  label === 'Extraction' ? '#FEE2E2' :
                  label === 'Dévitalisation' ? '#F7FEE7' :
                  '#EBF4FF',
                borderColor:
                  label === 'Détartrage' ? '#0EA5E9' :
                  label === 'Blanchiment par gouttières' ? '#A855F7' :
                  label === 'Blanchiment' ? '#6366F1' :
                  label === 'Bague' ? '#EAB308' :
                  label === 'Bridge zircone' ? '#14B8A6' :
                  label === 'Bridge' ? '#06B6D4' :
                  label === 'Extraction' ? '#EF4444' :
                  label === 'Dévitalisation' ? '#65A30D' :
                  '#3B82F6',
                color:
                  label === 'Détartrage' ? '#0C4A6E' :
                  label === 'Blanchiment par gouttières' ? '#581C87' :
                  label === 'Blanchiment' ? '#312E81' :
                  label === 'Bague' ? '#A16207' :
                  label === 'Bridge zircone' ? '#0F766E' :
                  label === 'Bridge' ? '#164E63' :
                  label === 'Extraction' ? '#991B1B' :
                  label === 'Dévitalisation' ? '#365314' :
                  '#1E40AF'
              }}
            >
              {label}
            </div>
          ))}
        </div>
        
        {/* Légendes à droite */}
        <div className="flex gap-4 text-xs" style={{ color: COLORS.text }}>
          <div className="flex items-center gap-2">
            <svg width="20" height="20">
              <rect
                x="2"
                y="2"
                width="16"
                height="16"
                rx="3"
                fill={COLORS.white}
                stroke={COLORS.border}
                strokeWidth="1.5"
              />
            </svg>
            <span>Dent définitive</span>
          </div>
          <div className="flex items-center gap-2">
            <svg width="20" height="20">
              <rect
                x="2"
                y="2"
                width="16"
                height="16"
                rx="3"
                fill={COLORS.babyBg}
                stroke={COLORS.babyBorder}
                strokeWidth="1.5"
              />
            </svg>
            <span>Dent de lait</span>
          </div>
          <div className="flex items-center gap-2">
            <svg width="20" height="20">
              <circle cx="10" cy="10" r="4" fill={COLORS.active} />
            </svg>
            <span>Traitement</span>
          </div>
        </div>
      </div>

      {/* Schéma dentaire SVG */}
      <svg
        width="100%"
        height="700"
        viewBox="0 0 1100 650"
        className="dental-chart w-full"
        style={{ background: 'transparent', maxWidth: '100%' }}
      >

        {/* Titre MAXILLAIRE (HAUT) */}
        <text
          x="550"
          y="40"
          textAnchor="middle"
          fill={COLORS.text}
          fontSize="18"
          fontFamily="sans-serif"
          fontWeight="700"
        >
          HAUT
        </text>

        {/* Arc maxillaire (dents permanentes) */}
        {maxillaryTeeth.map((tooth, idx) => {
          const point = maxillaryPoints[idx];
          if (!point) {
            console.warn(`Point manquant pour dent ${tooth} à l'index ${idx}`);
            return null;
          }
          return renderToothPill(tooth, point.x, point.y);
        })}

        {/* Arc maxillaire (dents de lait) */}
        {showBabyTeeth && maxillaryBabyTeeth.map((tooth, idx) => {
          const point = maxillaryBabyPoints[idx];
          if (!point) {
            console.warn(`Point manquant pour dent de lait ${tooth} à l'index ${idx}`);
            return null;
          }
          return renderToothPill(tooth, point.x, point.y);
        })}

        {/* Ligne de séparation centrale */}
        <line
          x1="100"
          y1="325"
          x2="1000"
          y2="325"
          stroke={COLORS.inactive}
          strokeWidth="2"
          strokeDasharray="10 10"
        />

        {/* Arc mandibulaire (dents de lait) */}
        {showBabyTeeth && mandibularBabyTeeth.map((tooth, idx) => {
          const point = mandibularBabyPoints[idx];
          if (!point) {
            console.warn(`Point manquant pour dent de lait ${tooth} à l'index ${idx}`);
            return null;
          }
          return renderToothPill(tooth, point.x, point.y);
        })}

        {/* Arc mandibulaire (dents permanentes) */}
        {mandibularTeeth.map((tooth, idx) => {
          const point = mandibularPoints[idx];
          if (!point) {
            console.warn(`Point manquant pour dent ${tooth} à l'index ${idx}`);
            return null;
          }
          return renderToothPill(tooth, point.x, point.y);
        })}

        {/* Titre MANDIBULAIRE (BAS) */}
        <text
          x="550"
          y="610"
          textAnchor="middle"
          fill={COLORS.text}
          fontSize="18"
          fontFamily="sans-serif"
          fontWeight="700"
        >
          BAS
        </text>
        
        {/* Labels DROITE et GAUCHE */}
        <text
          x="150"
          y="325"
          textAnchor="middle"
          fill={COLORS.text}
          fontSize="14"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          DROITE
        </text>
        <text
          x="950"
          y="325"
          textAnchor="middle"
          fill={COLORS.text}
          fontSize="14"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          GAUCHE
        </text>
      </svg>

      {/* Note d'export */}
      <div className="mt-4 text-xs text-gray-500 text-center">
        Schéma dentaire vectoriel en vue occlusale • Format FDI • Prêt pour impression A4
      </div>
    </div>
  );
};

export default OcclusiveView;
