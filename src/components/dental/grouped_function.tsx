import { useMemo } from 'react';

interface PlanItem {
  id: string;
  tooth_number: number;
  treatment_type: string;
  treatment_date: string | null;
  notes?: string | null;
  [key: string]: any; // Pour les propriétés supplémentaires
}

// Fonction pour décoder le numéro de dent enfant (1-35) vers la numérotation FDI (51-85)
const decodeToothNumber = (childTooth: number): number => {
  // Logique de décodage des dents de lait (à adapter selon votre système)
  if (childTooth >= 1 && childTooth <= 5) {
    // Dents supérieures droites (51-55)
    return 55 - childTooth + 51;
  } else if (childTooth >= 6 && childTooth <= 10) {
    // Dents supérieures gauches (61-65)
    return 65 - (childTooth - 5) + 61;
  } else if (childTooth >= 11 && childTooth <= 15) {
    // Dents inférieures gauches (71-75)
    return 75 - (childTooth - 10) + 71;
  } else if (childTooth >= 16 && childTooth <= 20) {
    // Dents inférieures droites (81-85)
    return 85 - (childTooth - 15) + 81;
  }
  return childTooth; // Retourne le numéro inchangé si hors plage
};

export const useGroupedTeeth = (planned: PlanItem[]) => {
  const grouped = useMemo(() => {
    const adultMap = new Map<number, PlanItem[]>();
    const childMap = new Map<number, PlanItem[]>();

    planned.forEach(p => {
      const toothNumber = p.tooth_number;

      // Les dents adultes sauvegardées (11-32) restent dans le schéma adulte
      if (toothNumber >= 11 && toothNumber <= 32) {
        const arr = adultMap.get(toothNumber) || [];
        arr.push(p);
        adultMap.set(toothNumber, arr);
      }
      // Les dents enfants encodées (1-35) sont décodées et vont dans le schéma enfant
      else if (toothNumber >= 1 && toothNumber <= 35) {
        const decodedChildTooth = decodeToothNumber(toothNumber);
        const arr = childMap.get(decodedChildTooth) || [];
        arr.push({ ...p, tooth_number: decodedChildTooth });
        childMap.set(decodedChildTooth, arr);
      }
    });

    // Retourner les maps séparées pour un contrôle plus précis
    return { adult: adultMap, child: childMap };
  }, [planned]);

  return grouped;
};
