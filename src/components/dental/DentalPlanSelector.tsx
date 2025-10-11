import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DentalPlan2D } from "./DentalPlan2D";

export function DentalPlanSelector({ 
  patientId, 
  planned, 
  onChanged 
}: { 
  patientId: string; 
  planned: any[];
  onChanged: () => void;
}) {
  const [activeTab, setActiveTab] = useState("adult");

  return (
    <Tabs 
      defaultValue="adult" 
      className="w-full"
      onValueChange={setActiveTab}
    >
      <TabsList className="grid w-full grid-cols-2 max-w-xs mb-6">
        <TabsTrigger value="adult">Adulte</TabsTrigger>
        <TabsTrigger value="child">Enfant</TabsTrigger>
      </TabsList>
      
      <TabsContent value="adult">
        <DentalPlan2D 
          patientId={patientId} 
          planned={planned} 
          onChanged={onChanged}
          patientType="adult"
        />
      </TabsContent>
      
      <TabsContent value="child">
        <DentalPlan2D 
          patientId={patientId} 
          planned={planned} 
          onChanged={onChanged}
          patientType="child"
        />
      </TabsContent>
    </Tabs>
  );
}
