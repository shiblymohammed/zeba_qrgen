import React, { useState } from 'react';
import api, { apiCall } from '../../utils/api';
import './QRGenerator.css';

interface QRGeneratorProps {
  onGenerate: (qrData: QRCodeData) => void;
}

export interface QRCodeData {
  id: string;
  locationName: string;
  uniqueUrl: string;
  qrCodeImage: string;
  createdAt: string;
}

const QRGenerator: React.FC<QRGeneratorProps> = ({ onGenerate }) => {
  const [locationName, setLocationName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const MAX_LENGTH = 255;

  const validateLocationName = (): boolean => {
    if (!locationName.trim()) {
      setError('Location name is required');
      return false;
    }
    if (locationName.length > MAX_LENGTH) {
      setError(`Location name must be ${MAX_LENGTH} characters or less`);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateLocationName()) {
      return;
    }

    setLoading(true);

    const { data, error: apiError } = await apiCall<{ location: QRCodeData }>(
      () => api.post('/api/qr/generate', { locationName: locationName.trim() })
    );

    setLoading(false);

    if (apiError) {
      setError(apiError);
    } else if (data?.location) {
      setLocationName('');
      onGenerate(data.location);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocationName(e.target.value);
    if (error) {
      setError(null);
    }
  };

  return (
    <div className="qr-generator">
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="locationName">Location Name</label>
          <input
            type="text"
            id="locationName"
            value={locationName}
            onChange={handleInputChange}
            placeholder="Enter location name"
            maxLength={MAX_LENGTH}
            disabled={loading}
            className={error ? 'error' : ''}
          />
          <small className="char-count">
            {locationName.length}/{MAX_LENGTH}
          </small>
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <button type="submit" disabled={loading || !locationName.trim()}>
          {loading ? 'Generating...' : 'Generate QR Code'}
        </button>
      </form>
    </div>
  );
};

export default QRGenerator;
