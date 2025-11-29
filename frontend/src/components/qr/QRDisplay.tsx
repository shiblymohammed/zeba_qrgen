import React from 'react';
import type { QRCodeData } from './QRGenerator';
import './QRDisplay.css';

interface QRDisplayProps {
  qrData: QRCodeData;
}

const QRDisplay: React.FC<QRDisplayProps> = ({ qrData }) => {
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="qr-display">
      <div className="qr-display-header">
        <h2>{qrData.locationName}</h2>
        <p className="creation-date">
          Created: {formatDate(qrData.createdAt)}
        </p>
      </div>

      <div className="qr-code-container">
        <img
          src={qrData.qrCodeImage}
          alt={`QR Code for ${qrData.locationName}`}
          className="qr-code-image"
        />
      </div>

      <div className="qr-info">
        <div className="info-item">
          <label>Unique URL:</label>
          <a
            href={qrData.uniqueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="unique-url"
          >
            {qrData.uniqueUrl}
          </a>
        </div>
      </div>
    </div>
  );
};

export default QRDisplay;
