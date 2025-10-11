import * as THREE from 'three';
import { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { 
  Environment, 
  OrbitControls, 
  PerspectiveCamera,
  useGLTF,
  useTexture,
  Float,
  Sparkles,
  Text3D,
  SoftShadows
} from '@react-three/drei';
import { Toggle } from '@/components/ui/toggle';
import { Label } from '@/components/ui/label';

import { EffectComposer, DepthOfField, Bloom } from '@react-three/postprocessing';
import { KernelSize } from 'postprocessing';
import { Tooth3D } from './Tooth3D';
import type { ToothType } from './Tooth3D';

// Configuration de l'arcade dentaire
interface ArchConfig {
  radius: number;
  height: number;
  startAngle: number;
  endAngle: number;
  toothCount: number;
  yOffset: number;
  rotation: [number, number, number];
}

interface ArchConfigs {
  upper: ArchConfig;
  lower: ArchConfig;
}

const ARCH_CONFIG: ArchConfigs = {
  upper: {
    radius: 4.0,      // Rayon légèrement augmenté pour accueillir plus de dents
    height: 0.3,     // Hauteur réduite pour un aspect plus réaliste
    startAngle: Math.PI * 0.1,  // Arc plus large pour accueillir 16 dents
    endAngle: Math.PI * 0.9,
    toothCount: 16,   // 16 dents en haut (8 de chaque côté)
    yOffset: 2.0,     // Position verticale ajustée
    rotation: [0.1, Math.PI, 0]  // Légère rotation vers le bas
  },
  lower: {
    radius: 3.8,      // Rayon légèrement plus petit que l'arcade supérieure
    height: -0.3,    // Hauteur négative pour l'arcade inférieure
    startAngle: Math.PI * 0.1,  // Même arc que l'arcade supérieure
    endAngle: Math.PI * 0.9,
    toothCount: 16,   // 16 dents en bas (8 de chaque côté)
    yOffset: -1.8,    // Position verticale ajustée pour l'arcade inférieure
    rotation: [-0.1, 0, 0]  // Légère rotation vers le haut
  }
};

// Types
type ArchType = 'upper' | 'lower';

interface ToothPosition {
  position: [number, number, number];
  rotation: [number, number, number];
  type: ToothType;
  number: string;
  isAdult?: boolean;
}

// Fonction pour calculer les positions des dents dans une arcade
const calculateToothPositions = (archType: ArchType): ToothPosition[] => {
  const config = ARCH_CONFIG[archType];
  const positions: ToothPosition[] = [];
  const angleStep = (config.endAngle - config.startAngle) / (config.toothCount - 1);
  
  // Types de dents dans l'ordre de l'arcade (7 dents par côté)
  const toothTypes: ToothType[] = [
    // Côté droit (de l'arrière vers l'avant)
    'molar', 'molar', 'premolar', 'canine', 'incisor', 'incisor', 'incisor',
    // Côté gauche (de l'avant vers l'arrière)
    'incisor', 'incisor', 'incisor', 'canine', 'premolar', 'molar', 'molar'
  ].slice(0, config.toothCount) as ToothType[];
  
  // Numérotation FDI (Fédération Dentaire Internationale)
  const toothNumbers = archType === 'upper' 
    ? [18, 17, 16, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28].slice(0, config.toothCount)
    : [48, 47, 46, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38].slice(0, config.toothCount);

  for (let i = 0; i < config.toothCount; i++) {
    const t = i / (config.toothCount - 1);
    
    // Calcul de l'angle avec une distribution non linéaire pour un arc plus naturel
    const angle = config.startAngle + (config.endAngle - config.startAngle) * (i / (config.toothCount - 1));
    
    // Ajustement du rayon pour créer une forme plus naturelle (plus étroit au niveau des incisives)
    const archCurve = Math.sin(t * Math.PI) * 0.5 + 0.5;
    const radius = config.radius * (0.85 + archCurve * 0.3);
    
    // Position en arc de cercle avec ajustement de hauteur
    const x = Math.cos(angle) * radius * (i < config.toothCount / 2 ? -1 : 1);
    const z = Math.sin(angle) * radius * (i < config.toothCount / 2 ? -1 : 1);
    
    // Ajustement de la hauteur pour suivre une courbe naturelle de l'arcade
    const heightCurve = Math.sin(t * Math.PI);
    const yOffset = config.yOffset + (archType === 'upper' 
      ? -Math.abs(heightCurve) * 0.4  // Courbe plus prononcée pour l'arcade supérieure
      : Math.abs(heightCurve) * 0.3); // Courbe plus douce pour l'arcade inférieure
    
    // Rotation pour que les dents pointent vers l'extérieur avec un angle naturel
    const rotationY = angle + (i < config.toothCount / 2 ? -Math.PI/2 : Math.PI/2);
    
    // Inclinaison naturelle des dents (plus prononcée pour les molaires)
    const distanceFromCenter = Math.abs(t - 0.5) * 2; // 0 au centre, 1 aux extrémités
    const tilt = (1 - distanceFromCenter) * 0.4; // Plus d'inclinaison au centre
    
    // Ajustement de l'inclinaison en fonction du type de dent
    let rotationX = 0;
    if (toothTypes[i] === 'molar') {
      rotationX = (archType === 'upper' ? -0.2 : 0.2);
    } else if (toothTypes[i] === 'premolar') {
      rotationX = (archType === 'upper' ? -0.1 : 0.1);
    } else if (toothTypes[i] === 'canine') {
      rotationX = (archType === 'upper' ? -0.05 : 0.05);
    }
    
    // Ajustement supplémentaire pour les incisives centrales
    if (toothTypes[i] === 'incisor') {
      rotationX = (archType === 'upper' ? 0.05 : -0.05);
    }
    
    // Légère rotation sur l'axe Z pour suivre la courbe de l'arcade
    const rotationZ = (t - 0.5) * 0.2;
    
    positions.push({
      position: [x, yOffset, z] as [number, number, number],
      rotation: [rotationX, rotationY, rotationZ] as [number, number, number],
      type: toothTypes[i],
      number: String(toothNumbers[i])
    });
  }
  
  return positions;
};

// Function to get tooth type based on position
const getToothType = (index: number, total: number) => {
  if (index === 0 || index === total - 1) return 'incisor';
  if (index === 1 || index === total - 2) return 'canine';
  if (index === 2 || index === total - 3) return 'premolar';
  return 'molar';
};

// Function to calculate tooth positions in an arch - alternative implementation
const calculateToothPositionsAlternative = (archType: 'upper' | 'lower') => {
  const config = ARCH_CONFIG[archType];
  const positions = [];
  const angleStep = (config.endAngle - config.startAngle) / (config.toothCount - 1);

  for (let i = 0; i < config.toothCount; i++) {
    const angle = config.startAngle + angleStep * i;
    const x = Math.cos(angle) * config.radius * (archType === 'upper' ? 1 : -1);
    const z = Math.sin(angle) * config.radius;
    const y = config.yOffset + (Math.random() * 0.2 - 0.1); // Slight vertical variation
    
    // Adjust rotation to face outwards
    const rotationY = angle + (archType === 'upper' ? -Math.PI / 2 : Math.PI / 2);
    
    positions.push({
      position: [x, y, z] as [number, number, number],
      rotation: [0, rotationY, 0] as [number, number, number],
      type: getToothType(i, config.toothCount)
    });
  }
  
  return positions;
};

interface DentalArchProps {
  patientType?: 'adult' | 'child';
}

export default function DentalArch({ patientType = 'adult' }: DentalArchProps): JSX.Element {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const [showAdultTeeth, setShowAdultTeeth] = useState(patientType === 'adult');
  
  // Calculate tooth positions for both arches based on patient type
  const { upperTeeth, lowerTeeth } = useMemo(() => {
    if (showAdultTeeth) {
      // Dents d'adulte (32 dents)
      const upperAdultTeeth = calculateToothPositions('upper');
      const lowerAdultTeeth = calculateToothPositions('lower');
      
      return {
        upperTeeth: upperAdultTeeth.map((tooth, i) => {
          // Numérotation FDI pour les dents d'adulte
          const toothNumber = i < 8 ? 18 - i : 28 - (i - 8);
          return {
            ...tooth,
            position: [
              tooth.position[0] * 1.1,
              tooth.position[1],
              tooth.position[2] * 1.0
            ] as [number, number, number],
            number: String(toothNumber),
            isAdult: true
          };
        }),
        lowerTeeth: lowerAdultTeeth.map((tooth, i) => {
          // Numérotation FDI pour les dents d'adulte
          const toothNumber = i < 8 ? 48 - i : 38 - (i - 8);
          return {
            ...tooth,
            position: [
              tooth.position[0] * 1.1,
              tooth.position[1],
              tooth.position[2] * 1.0
            ] as [number, number, number],
            number: String(toothNumber),
            isAdult: true
          };
        })
      };
    } else {
      // Dents d'enfant (20 dents)
      const upperChildTeeth = calculateToothPositions('upper');
      const lowerChildTeeth = calculateToothPositions('lower');
      
      // Pour les enfants, on ne garde que les dents de lait
      const childToothIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      
      return {
        upperTeeth: childToothIndices.map(i => {
          const tooth = upperChildTeeth[i];
          // Numérotation FDI pour les dents de lait (50-55 et 60-65 pour le haut, 70-75 et 80-85 pour le bas)
          const toothNumber = i < 5 ? 55 - i : 65 - (i - 5);
          return {
            ...tooth,
            position: [
              tooth.position[0] * 1.3, // Plus d'espace pour moins de dents
              tooth.position[1],
              tooth.position[2] * 1.0
            ] as [number, number, number],
            number: String(toothNumber),
            isAdult: false
          };
        }),
        lowerTeeth: childToothIndices.map(i => {
          const tooth = lowerChildTeeth[i];
          // Numérotation FDI pour les dents de lait
          const toothNumber = i < 5 ? 85 - i : 75 - (i - 5);
          return {
            ...tooth,
            position: [
              tooth.position[0] * 1.3, // Plus d'espace pour moins de dents
              tooth.position[1],
              tooth.position[2] * 1.0
            ] as [number, number, number],
            number: String(toothNumber),
            isAdult: false
          };
        })
      };
    }
  }, [showAdultTeeth]);
  
  // Set up camera and lights on mount
  useEffect(() => {
    // Position camera for a good side view
    camera.position.set(8, 2, 8);
    camera.lookAt(0, 0, 0);
  }, [camera]);
  
  // Animation loop for subtle movement
  useFrame(({ clock }) => {
    if (groupRef.current) {
      // Subtle breathing effect
      groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.2) * 0.1;
    }
  });

  return (
    <>
      {/* Main lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight 
        position={[10, 10, 5]} 
        intensity={1.5} 
        castShadow 
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <directionalLight 
        position={[-10, 10, -5]} 
        intensity={0.5} 
        castShadow 
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-5, 5, 5]} intensity={0.5} />
      
      {/* Environment and effects */}
      <Environment preset="studio" />
      <SoftShadows size={25} focus={0.6} samples={10} />
      
      {/* Post-processing */}
      <EffectComposer>
        <DepthOfField focusDistance={0.01} focalLength={0.2} bokehScale={2} />
        <Bloom 
          intensity={1.0} 
          kernelSize={KernelSize.HUGE} 
          luminanceThreshold={0.9}
          luminanceSmoothing={0.9}
        />
      </EffectComposer>
      
      {/* Dental arch group */}
      {/* Contrôles pour basculer entre adulte/enfant */}
      <group position={[0, 3, 0]}>
        <group position={[0, 0, 4]} rotation={[0, Math.PI, 0]}>
          <Text3D
            size={0.2}
            height={0.02}
            curveSegments={12}
            bevelEnabled
            bevelThickness={0.02}
            bevelSize={0.01}
            bevelOffset={0}
            bevelSegments={5}
            font="/fonts/helvetiker_regular.typeface.json"
          >
            {showAdultTeeth ? 'Dents Adultes' : 'Dents de Lait'}
            <meshStandardMaterial color={showAdultTeeth ? '#4CAF50' : '#2196F3'} />
          </Text3D>
          
          <group position={[0, -0.5, 0]} onClick={() => setShowAdultTeeth(!showAdultTeeth)}>
            <mesh position={[0, 0, 0.1]}>
              <boxGeometry args={[2, 0.5, 0.2]} />
              <meshStandardMaterial color={showAdultTeeth ? '#4CAF50' : '#2196F3'} />
            </mesh>
            <Text3D
              position={[-0.8, -0.15, 0.2]}
              size={0.15}
              height={0.01}
              font="/fonts/helvetiker_regular.typeface.json"
            >
              {showAdultTeeth ? 'Voir dents de lait' : 'Voir dents adultes'}
              <meshStandardMaterial color="white" />
            </Text3D>
          </group>
        </group>
      </group>
      
      <group ref={groupRef}>
        {/* Upper jaw */}
        <group position={[0, 0.5, 0]} rotation={[0.2, 0, 0]}>
          {upperTeeth.map((tooth, i) => (
            <group key={`upper-${i}`} position={tooth.position} rotation={tooth.rotation}>
              <Tooth3D
                position={[0, 0, 0]}
                toothNumber={tooth.number}
                isSelected={false}
                onClick={() => {}}
                treatmentType={undefined}
                type={tooth.type}
                toothType={tooth.type}
                scale={0.5}
                color="#f0f0f0"
              />
              {/* Numéro de la dent au-dessus */}
              <Text3D
                position={[0, 0.5, 0]}
                scale={0.15}
                lineHeight={0.5}
                letterSpacing={0.02}
                rotation={[0, Math.PI, 0]} // Rotation pour faire face à la caméra
                font="/fonts/helvetiker_regular.typeface.json"
              >
                {tooth.number}
                <meshStandardMaterial color="black" />
              </Text3D>
            </group>
          ))}
        </group>
        
        {/* Lower jaw */}
        <group position={[0, -0.7, 0]} rotation={[-0.2, 0, 0]}>
          {lowerTeeth.map((tooth, i) => (
            <group key={`lower-${i}`} position={tooth.position} rotation={[tooth.rotation[0], tooth.rotation[1] + Math.PI, tooth.rotation[2]]}>
              <Tooth3D
                position={[0, 0, 0]}
                toothNumber={tooth.number}
                isSelected={false}
                onClick={() => {}}
                treatmentType={undefined}
                type={tooth.type}
                toothType={tooth.type}
                scale={0.5}
                color="#f0f0f0"
              />
              {/* Numéro de la dent en dessous */}
              <Text3D
                position={[0, -0.5, 0]}
                scale={0.15}
                lineHeight={0.5}
                letterSpacing={0.02}
                rotation={[0, 0, 0]} // Pas de rotation pour le bas
                font="/fonts/helvetiker_regular.typeface.json"
              >
                {tooth.number}
                <meshStandardMaterial color="black" />
              </Text3D>
            </group>
          ))}
        </group>
        
        {/* Gum and bone structure */}
        <group>
          {/* Upper gum */}
          <group position={[0, 1.8, 0]}>
            <mesh rotation={[0.2, 0, 0]} castShadow>
              <torusGeometry args={[3.6, 0.8, 16, 64, Math.PI * 0.8]} />
              <meshStandardMaterial 
                color="#e8b4b4" 
                roughness={0.8}
                metalness={0.1}
                side={THREE.DoubleSide}
                transparent={true}
                opacity={0.95}
              />
            </mesh>
            {/* Palais (voûte palatine) */}
            <mesh position={[0, -0.5, 0]} rotation={[-Math.PI/4, 0, 0]}>
              <sphereGeometry args={[3.8, 32, 32, 0, Math.PI * 2, 0, Math.PI/2.5]} />
              <meshStandardMaterial 
                color="#f0d9d9" 
                roughness={0.7}
                metalness={0.1}
                side={THREE.BackSide}
                transparent={true}
                opacity={0.9}
              />
            </mesh>
          </group>
          
          {/* Lower gum */}
          <group position={[0, -1.6, 0]}>
            <mesh rotation={[-0.2, 0, 0]} castShadow>
              <torusGeometry args={[3.4, 0.7, 16, 64, Math.PI * 0.7]} />
              <meshStandardMaterial 
                color="#e8b4b4" 
                roughness={0.8}
                metalness={0.1}
                side={THREE.DoubleSide}
                transparent={true}
                opacity={0.95}
              />
            </mesh>
            {/* Plancher buccal */}
            <mesh position={[0, 0.4, 0]} rotation={[Math.PI/4, 0, 0]}>
              <sphereGeometry args={[3.6, 32, 32, 0, Math.PI * 2, 0, Math.PI/3]} />
              <meshStandardMaterial 
                color="#f0e0e0" 
                roughness={0.8}
                metalness={0.1}
                side={THREE.FrontSide}
                transparent={true}
                opacity={0.8}
              />
            </mesh>
          </group>
          
          {/* Palate (roof of the mouth) */}
          <mesh position={[0, 0.5, -1]} rotation={[-Math.PI/3, 0, 0]} castShadow>
            <sphereGeometry args={[4, 32, 32, 0, Math.PI * 2, 0, Math.PI/3]} />
            <meshStandardMaterial 
              color="#f0d9d9" 
              roughness={0.8}
              metalness={0.1}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>
      
      {/* Controls */}
      <OrbitControls 
        enableZoom={true}
        enablePan={true}
        enableRotate={true}
        minDistance={5}
        maxDistance={15}
        autoRotate={false}
      />
    </>
  );
}
