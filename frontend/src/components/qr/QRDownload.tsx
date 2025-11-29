import React from 'react';
import type { QRCodeData } from './QRGenerator';
import './QRDownload.css';

interface QRDownloadProps {
  qrData: QRCodeData;
}

const QRDownload: React.FC<QRDownloadProps> = ({ qrData }) => {
  const handleDownload = () => {
    if (!qrData.qrCodeImage) {
      console.error('QR code image is not available');
      return;
    }

    // Convert base64 to blob
    // Remove the data:image/png;base64, prefix if present
    const base64Data = qrData.qrCodeImage.replace(/^data:image\/png;base64,/, '');
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);
    
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'image/png' });
    
    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    // Generate filename from location name
    const sanitizedName = qrData.locationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    
    link.href = url;
    link.download = `qr-code-${sanitizedName}.png`;
    
    // Trigger download
    document.body.appendChild(link);
    link.click();
    
    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="qr-download">
      <button onClick={handleDownload} className="download-button">
        Download QR Code
      </button>
      <p className="download-hint">
        Download as PNG image for printing
      </p>
    </div>
  );
};

export default QRDownload;
