import { Button } from '@/components/ui/button';
import { Download, Printer } from 'lucide-react';
import { OcclusiveView } from './OcclusiveView';
import { ToothDiagnosis } from '@/types/dental';

interface ExportOcclusiveViewProps {
  diagnoses?: ToothDiagnosis[];
  absentTeeth?: string[];
  selectedTeeth?: string[];
  patientName?: string;
  patientId?: string;
}

export const ExportOcclusiveView = ({
  diagnoses = [],
  absentTeeth = [],
  selectedTeeth = [],
  patientName = '',
  patientId = '',
}: ExportOcclusiveViewProps) => {
  
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadSVG = () => {
    // Créer un SVG pour l'export
    const svgElement = document.querySelector('.dental-chart');
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `schema-dentaire-${patientId || 'patient'}-${new Date().toISOString().split('T')[0]}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPNG = async () => {
    const svgElement = document.querySelector('.dental-chart') as SVGElement;
    if (!svgElement) return;

    // Créer un canvas pour convertir SVG en PNG
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dimensions A4 paysage à 300 DPI
    canvas.width = 3508;
    canvas.height = 2480;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const img = new Image();
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    img.onload = () => {
      // Fond blanc
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Dessiner le SVG centré et agrandi
      const scale = Math.min(canvas.width / 560, canvas.height / 500);
      const x = (canvas.width - 560 * scale) / 2;
      const y = (canvas.height - 500 * scale) / 2;
      ctx.drawImage(img, x, y, 560 * scale, 500 * scale);

      // Télécharger le PNG
      canvas.toBlob((blob) => {
        if (!blob) return;
        const pngUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `schema-dentaire-${patientId || 'patient'}-${new Date().toISOString().split('T')[0]}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(pngUrl);
      }, 'image/png');

      URL.revokeObjectURL(url);
    };

    img.src = url;
  };

  return (
    <div className="space-y-4">
      {/* Barre d'outils d'export */}
      <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg border border-gray-200 print:hidden">
        <div>
          <h3 className="font-semibold text-gray-800">Schéma dentaire vectoriel</h3>
          {patientName && (
            <p className="text-sm text-gray-600">Patient: {patientName} {patientId && `(#${patientId})`}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" />
            Imprimer
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadSVG}>
            <Download className="w-4 h-4 mr-2" />
            SVG
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadPNG}>
            <Download className="w-4 h-4 mr-2" />
            PNG (300 DPI)
          </Button>
        </div>
      </div>

      {/* Vue occlusale */}
      <div className="bg-white p-8 rounded-lg border border-gray-200">
        <OcclusiveView
          diagnoses={diagnoses}
          absentTeeth={absentTeeth}
          selectedTeeth={selectedTeeth}
          showBabyTeeth={true}
        />
      </div>

      {/* Styles d'impression */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .dental-chart, .dental-chart * {
            visibility: visible;
          }
          .dental-chart {
            position: absolute;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
          }
          @page {
            size: A4 landscape;
            margin: 20mm;
          }
        }
      `}</style>
    </div>
  );
};

export default ExportOcclusiveView;
