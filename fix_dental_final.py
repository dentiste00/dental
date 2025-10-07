#!/usr/bin/env python3
import re

# Chemin du fichier
file_path = r'c:\Users\moham\Downloads\grin-aid-main (1)\grin-aid-main\src\components\dental\DentalPlan2D.tsx'

# Lire le fichier
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

print("Fichier lu avec succès")

# Remplacer les occurrences dans la section adulte (ligne ~448)
content = re.sub(
    r'(\s+){(grouped\.get\(tooth\) \(\| \[\]\)\.map\(\(p\) => \(\s+)',
    r'\1{(grouped.adult.get(tooth) || []).map((p) => (',
    content,
    count=1  # Seulement la première occurrence
)

# Remplacer les occurrences dans la section enfant (ligne ~484)
content = re.sub(
    r'(\s+){(grouped\.get\(tooth\) \(\| \[\]\)\.map\(\(p\) => \(\s+)',
    r'\1{(grouped.child.get(tooth) || []).map((p) => (',
    content,
    count=1  # Seulement la deuxième occurrence
)

# Écrire le fichier corrigé
with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Corrections appliquées avec succès!")
print("- Ligne 448: grouped.get → grouped.adult.get")
print("- Ligne 484: grouped.get → grouped.child.get")
