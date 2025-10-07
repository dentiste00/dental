import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Trash2, Pencil } from 'lucide-react';
import { ToothDiagnosis } from '@/types/dental';

interface TreatmentPlanTableProps {
  diagnoses: ToothDiagnosis[];
  onDelete: (id: string) => void;
  onEdit: (diagnosis: ToothDiagnosis) => void;
  customPrices: Record<string, number>;
}

export const TreatmentPlanTable = ({ diagnoses, onDelete, onEdit, customPrices }: TreatmentPlanTableProps) => {
  if (diagnoses.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-lg">
        Aucun diagnostic n'a été enregistré pour le moment.
      </div>
    );
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'high': return 'Haute';
      case 'medium': return 'Moyenne';
      case 'low': return 'Basse';
      default: return priority;
    }
  };

  return (
    <div className="border rounded-lg overflow-hidden shadow-sm">
      <Table className="text-base">
        <TableHeader className="bg-gray-50">
          <TableRow>
            <TableHead className="w-20 font-semibold text-gray-900">Dent</TableHead>
            <TableHead className="font-semibold text-gray-900">Diagnostic</TableHead>
            <TableHead className="font-semibold text-gray-900">Traitements</TableHead>
            <TableHead className="w-32 font-semibold text-gray-900">Priorité</TableHead>
            <TableHead className="w-32 font-semibold text-gray-900">Coût</TableHead>
            <TableHead className="w-36 font-semibold text-gray-900">Date</TableHead>
            <TableHead className="w-24"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {diagnoses.map((diagnosis) => (
            <TableRow key={diagnosis.id}>
              <TableCell className="py-4 font-semibold text-gray-900">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-800 text-sm font-bold">
                  {diagnosis.toothNumber}
                </span>
              </TableCell>
              <TableCell className="py-4">
                <span className="text-gray-900 font-medium">{diagnosis.diagnosis}</span>
              </TableCell>
              <TableCell className="py-4">
                <div className="flex flex-wrap gap-2">
                  {diagnosis.treatments.map((treatment, index) => (
                    <div 
                      key={index} 
                      className="inline-flex items-center px-3 py-1 rounded-md text-sm font-medium bg-blue-50 text-blue-800 border border-blue-100"
                    >
                      {treatment}
                      {customPrices[treatment] && (
                        <span className="ml-1.5 text-sm font-semibold text-blue-600">
                          {customPrices[treatment]} DHS
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </TableCell>
              <TableCell className="py-4">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getPriorityColor(diagnosis.priority)}`}>
                  {getPriorityLabel(diagnosis.priority)}
                </span>
              </TableCell>
              <TableCell className="py-4 font-semibold text-gray-900">
                <div className="text-lg">{diagnosis.cost} DHS</div>
              </TableCell>
              <TableCell className="py-4 text-gray-700">
                {diagnosis.date ? new Date(diagnosis.date).toLocaleDateString('fr-FR', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                }) : 'N/A'}
              </TableCell>
              <TableCell className="py-4">
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 w-9 p-0"
                    onClick={() => onEdit(diagnosis)}
                    title="Modifier"
                  >
                    <Pencil className="h-4 w-4 text-blue-600" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 w-9 p-0 text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
                    onClick={() => onDelete(diagnosis.id)}
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="border-t px-4 py-3 flex justify-between items-center bg-muted/50">
        <div className="text-sm text-muted-foreground">
          {diagnoses.length} diagnostic(s)
        </div>
        <div className="font-medium">
          Total : {diagnoses.reduce((sum, d) => sum + d.cost, 0)} DHS
        </div>
      </div>
    </div>
  );
};

export default TreatmentPlanTable;
