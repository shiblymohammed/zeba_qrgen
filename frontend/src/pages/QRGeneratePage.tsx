import React, { useState } from 'react';
import QRGenerator, { type QRCodeData } from '../components/qr/QRGenerator';
import QRDisplay from '../components/qr/QRDisplay';
import QRDownload from '../components/qr/QRDownload';
import './QRGeneratePage.css';

const QRGeneratePage: React.FC = () => {
  const [qrData, setQrData] = useState<QRCodeData | null>(null);

  const handleGenerate = (data: QRCodeData) => {
    setQrData(data);
  };

  const handleGenerateAnother = () => {
    setQrData(null);
  };

  return (
    <div className="qr-generate-page">
      <h1>Generate QR Code</h1>

      {!qrData ? (
        <div className="generator-section">
          <p>Create a new QR code for a location</p>
          <QRGenerator onGenerate={handleGenerate} />
        </div>
      ) : (
        <div className="result-section">
          <QRDisplay qrData={qrData} />
          <QRDownload qrData={qrData} />
          
          <div className="actions">
            <button onClick={handleGenerateAnother} className="generate-another-button">
              Generate Another QR Code
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default QRGeneratePage;
