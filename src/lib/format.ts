/**
 * Formatage des montants en MAD
 * @param amount Montant à formater
 * @returns Montant formaté avec le symbole MAD
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

/**
 * Calcule le pourcentage de variation entre deux valeurs
 * @param current Valeur actuelle
 * @param previous Valeur précédente
 * @returns Pourcentage de variation formaté
 */
export const calculatePercentageChange = (current: number, previous: number): string => {
  if (previous === 0) return '0%';
  const change = ((current - previous) / previous) * 100;
  return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
};
