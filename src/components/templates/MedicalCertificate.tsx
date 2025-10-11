import React from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface MedicalCertificateProps {
  patientName: string;
  birthDate: string;
  address: string;
  diagnosis: string;
  startDate: string;
  endDate: string;
  doctorName: string;
  rppsNumber: string;
  clinicAddress: string;
  phone: string;
}

export const MedicalCertificate: React.FC<MedicalCertificateProps> = ({
  patientName,
  birthDate,
  address,
  diagnosis,
  startDate,
  endDate,
  doctorName,
  rppsNumber,
  clinicAddress,
  phone,
}) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, 'dd MMMM yyyy', { locale: fr });
  };

  return (
    <div className="p-8 max-w-4xl mx-auto bg-white text-gray-800">
      {/* En-tête */}
      <div className="text-center mb-8">
        <div className="text-2xl font-bold mb-2">CABINET DENTAIRE</div>
        <div className="text-lg">Dr. {doctorName}</div>
        <div className="text-sm">Chirurgien-Dentiste</div>
        <div className="text-sm">N° ADELI: {rppsNumber}</div>
      </div>

      {/* Adresse du cabinet */}
      <div className="text-right mb-12 text-sm">
        <div>{clinicAddress}</div>
        <div>Tél: {phone}</div>
      </div>

      {/* Titre */}
      <div className="text-center mb-12">
        <h1 className="text-2xl font-bold mb-4">CERTIFICAT MÉDICAL</h1>
        <div className="border-t-2 border-b-2 border-black py-2 inline-block px-8">
          D'ARRÊT DE TRAVAIL
        </div>
      </div>

      {/* Corps du certificat */}
      <div className="mb-8 space-y-6">
        <div className="text-right">
          Fait à <span className="font-semibold">Casablanca</span>, le {formatDate(new Date().toISOString())}
        </div>

        <div>
          <p>Je soussigné(e), Dr. {doctorName}, chirurgien-dentiste,</p>
          <p>certifie avoir examiné ce jour :</p>
        </div>

        <div className="pl-8">
          <p>Nom et prénom : <span className="font-semibold">{patientName}</span></p>
          <p>Né(e) le : <span className="font-semibold">{formatDate(birthDate)}</span></p>
          <p>Demeurant : <span className="font-semibold">{address}</span></p>
        </div>

        <div>
          <p>Et avoir constaté les faits suivants :</p>
          <p className="italic mt-2">{diagnosis}</p>
        </div>

        <div>
          <p>En conséquence, je prescris :</p>
          <p className="mt-2">
            Un arrêt de travail de principe pour la période du 
            <span className="font-semibold"> {formatDate(startDate)} </span>
            au 
            <span className="font-semibold"> {formatDate(endDate)}</span>.
          </p>
          <p className="mt-2">
            Durée : <span className="font-semibold">
              {Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))} jours
            </span>
          </p>
        </div>

        <div>
          <p>En foi de quoi, le présent certificat est établi pour servir et valoir ce que de droit.</p>
        </div>
      </div>

      {/* Signature */}
      <div className="mt-16 text-right">
        <div className="mb-4">Le Chirurgien-Dentiste</div>
        <div className="mt-16">
          <div className="border-t-2 border-black w-1/3 ml-auto"></div>
          <div>Dr. {doctorName}</div>
        </div>
      </div>
    </div>
  );
};

export default MedicalCertificate;
