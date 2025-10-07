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
