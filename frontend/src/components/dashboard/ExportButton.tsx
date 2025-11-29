import React, { useState } from 'react';
import api from '../../utils/api';
import './ExportButton.css';

interface ExportButtonProps {
  locationId?: string;
  startDate?: string;
  endDate?: string;
}

const ExportButton: React.FC<ExportButtonProps> = ({ locationId, startDate, endDate }) => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleExport = async () => {
    setLoading(true);
    setMessage(null);

    try {
      const params = new URLSearchParams({
        format: 'csv',
      });

      if (locationId) {
        params.append('locationId', locationId);
      }
      if (startDate) {
        params.append('startDate', startDate);
      }
      if (endDate) {
        params.append('endDate', endDate);
      }

      const response = await api.get(`/api/scans/export?${params.toString()}`, {
        responseType: 'blob',
      });

      // Create a blob from the response
      const blob = new Blob([response.data], { type: 'text/csv' });
      
      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename with current date
      const date = new Date().toISOString().split('T')[0];
      link.download = `scan-logs-${date}.csv`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setMessage({ type: 'success', text: 'Scan logs exported successfully!' });
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (error: any) {
      console.error('Export error:', error);
      
      let errorMessage = 'Failed to export scan logs';
      
      if (error.response?.status === 401) {
        errorMessage = 'Unauthorized. Please log in again.';
      } else if (error.response?.status === 404) {
        errorMessage = 'No scan logs found to export';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage({ type: 'error', text: errorMessage });
      
      // Clear error message after 5 seconds
      setTimeout(() => {
        setMessage(null);
      }, 5000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="export-button-container">
      <button
        onClick={handleExport}
        disabled={loading}
        className={`export-button ${loading ? 'loading' : ''}`}
      >
        {loading ? (
          <>
            <span className="spinner"></span>
            Exporting...
          </>
        ) : (
          <>
            <span className="export-icon">⬇</span>
            Export to CSV
          </>
        )}
      </button>
      
      {message && (
        <div className={`export-message ${message.type}`}>
          {message.text}
        </div>
      )}
    </div>
  );
};

export default ExportButton;
