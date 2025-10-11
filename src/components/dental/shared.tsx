import { memo, useMemo } from 'react';
import { MeshStandardMaterial, Color } from 'three';

// Composant pour les gencives avec mémoïsation
export const Gum = memo(() => {
  const gumMaterial = useMemo(() => new MeshStandardMaterial({ 
    color: new Color('#f4a5ae'),
    roughness: 0.7,
    side: 2,
    transparent: true,
    opacity: 0.9
  }), []);

  return (
    <>
      {/* Gencive supérieure (forme d'arc) */}
      <mesh position={[0, 0, 2.5]} rotation={[0, 0, 0]} receiveShadow>
        <torusGeometry args={[2.5, 0.4, 16, 32, Math.PI * 0.9]} />
        <primitive object={gumMaterial} attach="material" />
      </mesh>
      
      {/* Gencive inférieure (forme d'arc) */}
      <mesh position={[0, 0, -2.5]} rotation={[0, Math.PI, 0]} receiveShadow>
        <torusGeometry args={[2.5, 0.4, 16, 32, Math.PI * 0.9]} />
        <primitive object={gumMaterial} attach="material" />
      </mesh>
    </>
  );
});

// Composant pour les lumières avec mémoïsation
export const SceneLights = memo(() => {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight 
        position={[5, 10, 5]} 
        intensity={1.2} 
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
      />
      <directionalLight position={[-5, 5, -5]} intensity={0.3} />
      <pointLight position={[0, 10, 5]} intensity={0.8} />
      <pointLight position={[0, 10, -5]} intensity={0.5} />
    </>
  );
});

// Configuration des traitements dentaires
export interface TreatmentConfig {
  [key: string]: {
    color: string;
    opacity: number;
    roughness: number;
    metalness: number;
  };
}

export const TREATMENT_CONFIG: TreatmentConfig = {
  "Carie": { color: "#8b4513", opacity: 0.8, roughness: 1, metalness: 0.1 },
  "Plombage": { color: "#c0c0c0", opacity: 0.9, roughness: 0.3, metalness: 0.8 },
  "Couronne": { color: "#ffd700", opacity: 1, roughness: 0.2, metalness: 1 },
  "Extraction": { color: "#000000", opacity: 0.7, roughness: 1, metalness: 0 },
  "Canal": { color: "#8b0000", opacity: 0.9, roughness: 0.5, metalness: 0.2 },
  "Blanchiment": { color: "#ffffff", opacity: 0.8, roughness: 0.2, metalness: 0.1 },
  "Nettoyage": { color: "#e6f7e6", opacity: 0.9, roughness: 0.5, metalness: 0.1 },
  "Implant": { color: "#4682b4", opacity: 0.9, roughness: 0.4, metalness: 0.3 },
  "Inlay/Onlay": { color: "#d2b48c", opacity: 0.9, roughness: 0.3, metalness: 0.4 },
  "Facette": { color: "#fff5e6", opacity: 0.9, roughness: 0.2, metalness: 0.3 },
  "Bridge": { color: "#8fbc8f", opacity: 0.9, roughness: 0.3, metalness: 0.2 },
  "Orthodontie": { color: "#9370db", opacity: 0.9, roughness: 0.4, metalness: 0.1 },
  "Pulpectomie": { color: "#8b008b", opacity: 0.9, roughness: 0.5, metalness: 0.2 },
};

// Fonction utilitaire pour obtenir la couleur d'un traitement
export const getTreatmentColor = (treatmentType: string): string => {
  return TREATMENT_CONFIG[treatmentType]?.color || "#999999";
};
