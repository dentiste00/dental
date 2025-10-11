'use client';

import React, { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Printer, Download, ArrowLeft } from 'lucide-react';
import { MedicalCertificate } from '@/components/templates/MedicalCertificate';
import { usePatient } from '@/hooks/usePatients';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export default function CertificatePage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  // Récupérer les données du patient
  const { data: patient, isLoading } = usePatient(id as string);
  
  // État pour le formulaire
  const [formData, setFormData] = useState({
    diagnosis: 'Soins dentaires nécessitant un arrêt de travail',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  // Données du médecin (à remplacer par les données de l'utilisateur connecté)
  const doctorData = {
    name: 'Jean Dupont',
    rppsNumber: '12345678901',
    clinicAddress: '123 Avenue des Dentistes, 75000 Paris',
    phone: '01 23 45 67 89',
  };

  // Gestion des changements du formulaire
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Impression du certificat
  const handlePrint = () => {
    window.print();
  };

  if (isLoading || !patient) {
    return <div className="p-4">Chargement des données du patient...</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <div className="mb-6">
        <Button 
          variant="outline" 
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour
        </Button>
        
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Certificat médical</h1>
          <div className="space-x-2">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="mr-2 h-4 w-4" />
              Imprimer
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <Download className="mr-2 h-4 w-4" />
              Télécharger PDF
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <div className="mb-6 p-4 border rounded">
          <h2 className="text-lg font-semibold mb-4">Paramètres du certificat</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Diagnostic</label>
              <textarea
                name="diagnosis"
                value={formData.diagnosis}
                onChange={handleChange}
                className="w-full p-2 border rounded"
                rows={3}
              />
            </div>
            <div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  className="w-full p-2 border rounded"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin</label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleChange}
                  min={formData.startDate}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Aperçu du certificat */}
        <div className="border rounded p-2">
          <MedicalCertificate
            patientName={`${patient.first_name} ${patient.last_name}`}
            birthDate={patient.date_of_birth || new Date().toISOString()}
            address={patient.address || 'Non spécifié'}
            diagnosis={formData.diagnosis}
            startDate={formData.startDate}
            endDate={formData.endDate}
            doctorName={doctorData.name}
            rppsNumber={doctorData.rppsNumber}
            clinicAddress={doctorData.clinicAddress}
            phone={doctorData.phone}
          />
        </div>
      </div>

      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-area, .print-area * {
            visibility: visible;
          }
          .print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          button, .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
