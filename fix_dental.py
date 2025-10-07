import re

# Lire le fichier
with open(r'c:\Users\moham\Downloads\grin-aid-main (1)\grin-aid-main\src\components\dental\DentalPlan2D.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Remplacer les occurrences spécifiques
# Ligne adulte (~448)
content = re.sub(r'(\s+){(grouped\.get\(tooth\) \(\| \[\]\)\.map\(\(p\) => \(', r'\1{(grouped.adult.get(tooth) || []).map((p) => (', content)

# Ligne enfant (~484)
content = re.sub(r'(\s+){(grouped\.get\(tooth\) \(\| \[\]\)\.map\(\(p\) => \(', r'\1{(grouped.child.get(tooth) || []).map((p) => (', content)

# Écrire le fichier corrigé
with open(r'c:\Users\moham\Downloads\grin-aid-main (1)\grin-aid-main\src\components\dental\DentalPlan2D_fixed.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fichier corrigé créé : DentalPlan2D_fixed.tsx")
