import { useRef } from "react";
import { Group } from "three";
import { useFrame } from "@react-three/fiber";

interface Tooth3DProps {
  position: [number, number, number];
  toothNumber: number;
  // Backward compatibility: if treatmentType is provided, it will be used.
  treatmentType?: string;
  // New: support multiple treatments on a single tooth
  treatments?: string[];
  onClick: () => void;
  isSelected: boolean;
}

const getTreatmentColor = (treatmentType?: string): string => {
  if (!treatmentType) return "#f5f5f5"; // Blanc cassé naturel
  
  const colors: { [key: string]: string } = {
    "Carie": "#ff6b6b",
    "Plombage": "#4dabf7",
    "Couronne": "#ffd43b",
    "Extraction": "#495057",
    "Canal": "#fa5252",
    "Blanchiment": "#ffffff",
    "Nettoyage": "#51cf66",
    "Implant": "#748ffc",
  };
  
  return colors[treatmentType] || "#f5f5f5";
};

export function Tooth3D({ position, toothNumber, treatmentType, treatments, onClick, isSelected }: Tooth3DProps) {
  const meshRef = useRef<Group>(null);
  const primaryType = (treatments && treatments.length > 0 ? treatments[0] : treatmentType);
  const color = getTreatmentColor(primaryType);

  useFrame(() => {
    if (meshRef.current && isSelected) {
      meshRef.current.rotation.y += 0.01;
    }
  });

  // Different tooth types based on position
  const isMolar = toothNumber % 8 >= 6 || toothNumber % 8 === 0; // Back teeth
  const isPremolar = toothNumber % 8 >= 4 && toothNumber % 8 < 6; // Middle teeth
  const isFront = toothNumber % 8 < 4; // Front teeth

  return (
    <group position={position}>
      <group ref={meshRef} onClick={onClick}>
        {/* Crown (visible part) - Rounded shape */}
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <boxGeometry 
            args={
              isMolar ? [0.35, 0.4, 0.35] : 
              isPremolar ? [0.3, 0.35, 0.3] : 
              [0.25, 0.4, 0.22]
            } 
          />
          <meshStandardMaterial 
            color={color} 
            metalness={0.1}
            roughness={0.3}
          />
        </mesh>

        {/* Additional roots for molars */}
        {isMolar && (
          <>
            <mesh position={[-0.08, -0.3, 0]} castShadow receiveShadow>
              <coneGeometry args={[0.06, 0.5, 8]} />
              <meshStandardMaterial 
                color={(primaryType ? color : "#e8d5b7")}
                metalness={0.1}
                roughness={0.8}
              />
            </mesh>
            <mesh position={[0.08, -0.3, 0]} castShadow receiveShadow>
              <coneGeometry args={[0.06, 0.5, 8]} />
              <meshStandardMaterial 
                color={treatmentType ? color : "#e8d5b7"}
                metalness={0.1}
                roughness={0.8}
              />
            </mesh>
          </>
        )}
        
        {/* Single root for other teeth */}
        {!isMolar && (
          <mesh position={[0, -0.2, 0]} castShadow receiveShadow>
            <coneGeometry 
              args={[
                isPremolar ? 0.08 : 0.07, 
                isPremolar ? 0.5 : 0.6, 
                8
              ]} 
            />
            <meshStandardMaterial 
              color={treatmentType ? color : "#e8d5b7"}
              metalness={0.1}
              roughness={0.8}
            />
          </mesh>
        )}
      </group>

      {/* Hover highlight */}
      {isSelected && (
        <mesh position={[0, 0, 0]} scale={1.4}>
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshBasicMaterial color="#4dabf7" wireframe opacity={0.6} transparent />
        </mesh>
      )}

      {/* Multiple treatment indicators (dots) */}
      {treatments && treatments.length > 0 && (
        <group>
          {treatments.slice(0, 4).map((t, idx) => {
            const angle = (idx / Math.min(4, treatments.length)) * Math.PI * 2;
            const r = 0.45;
            const dx = Math.cos(angle) * r;
            const dz = Math.sin(angle) * r;
            const dotColor = getTreatmentColor(t);
            return (
              <mesh key={idx} position={[dx, 0.85, dz]}>
                <sphereGeometry args={[0.05, 12, 12]} />
                <meshStandardMaterial color={dotColor} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}
