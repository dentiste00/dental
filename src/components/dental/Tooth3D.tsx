import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export type ToothType = 'incisor' | 'canine' | 'premolar' | 'molar';

interface Tooth3DProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  color?: string;
  toothType?: ToothType;
  toothNumber?: string;
  isSelected?: boolean;
  onClick?: () => void;
  treatmentType?: string;
  type: ToothType;
}

export function Tooth3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  color = '#ffffff',
  toothType = 'molar',
  isSelected = false,
  onClick,
  toothNumber,
  treatmentType,
  type
}: Tooth3DProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Animation de base
  useFrame(() => {
    if (meshRef.current) {
      // Ajoutez des animations ici si nécessaire
    }
  });

  // Définir la géométrie en fonction du type de dent
  const getGeometry = () => {
    switch(toothType) {
      case 'incisor':
        return <boxGeometry args={[0.5, 1, 0.3]} />;
      case 'canine':
        return <cylinderGeometry args={[0.4, 0.3, 1, 4]} />;
      case 'premolar':
        return <boxGeometry args={[0.7, 0.8, 0.6]} />;
      case 'molar':
      default:
        return <boxGeometry args={[0.9, 0.8, 0.9]} />;
    }
  };

  const toothColor = isSelected ? '#ffcc00' : treatmentType ? '#4CAF50' : color;
  
  return (
    <mesh
      ref={meshRef}
      position={position}
      rotation={rotation}
      scale={scale}
      castShadow
      receiveShadow
      onClick={onClick}
    >
      {getGeometry()}
      <meshStandardMaterial 
        color={toothColor} 
        roughness={0.2}
        metalness={0.7}
        transparent={!!treatmentType}
        opacity={treatmentType ? 0.7 : 1}
      />
    </mesh>
  );
}

export default Tooth3D;
