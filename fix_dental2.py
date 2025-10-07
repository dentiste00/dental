import re

# Lire le fichier
with open(r'c:\Users\moham\Downloads\grin-aid-main (1)\grin-aid-main\src\components\dental\DentalPlan2D.tsx', 'r') as f:
    lines = f.readlines()

# Remplacer les lignes spécifiques
for i in range(len(lines)):
    if 'grouped.get(tooth)' in lines[i]:
        if i < 460:  # Section adulte
            lines[i] = lines[i].replace('grouped.get(tooth)', 'grouped.adult.get(tooth)')
        else:  # Section enfant
            lines[i] = lines[i].replace('grouped.get(tooth)', 'grouped.child.get(tooth)')

# Écrire le fichier corrigé
with open(r'c:\Users\moham\Downloads\grin-aid-main (1)\grin-aid-main\src\components\dental\DentalPlan2D_fixed.tsx', 'w') as f:
    f.writelines(lines)

print("Modifications appliquées avec succès!")
