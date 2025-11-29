import React, { useEffect, useState } from 'react';
import api, { apiCall } from '../../utils/api';
import './LocationList.css';

interface Location {
  id: string;
  locationName: string;
  scanCount: number;
  createdAt: string;
  lastScannedAt: string | null;
}

interface LocationsResponse {
  locations: Location[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

type SortField = 'locationName' | 'scanCount';
type SortOrder = 'asc' | 'desc';

const LocationList: React.FC = () => {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<SortField>('scanCount');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const limit = 10;

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1); // Reset to first page on search
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchLocations = async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      sortBy,
      order,
    });

    if (debouncedSearch) {
      params.append('search', debouncedSearch);
    }

    const result = await apiCall<LocationsResponse>(() => 
      api.get(`/api/qr/locations?${params.toString()}`)
    );

    if (result.error) {
      setError(result.error);
    } else if (result.data) {
      setLocations(result.data.locations);
      setTotalPages(result.data.pagination.totalPages);
      setTotal(result.data.pagination.total);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchLocations();
  }, [page, sortBy, order, debouncedSearch]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder(field === 'scanCount' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const renderPagination = () => {
    const pages = [];
    const maxVisible = 5;
    let startPage = Math.max(1, page - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);

    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => setPage(i)}
          className={`page-button ${i === page ? 'active' : ''}`}
        >
          {i}
        </button>
      );
    }

    return (
      <div className="pagination">
        <button
          onClick={() => setPage(page - 1)}
          disabled={page === 1}
          className="page-button"
        >
          Previous
        </button>
        {startPage > 1 && (
          <>
            <button onClick={() => setPage(1)} className="page-button">1</button>
            {startPage > 2 && <span className="page-ellipsis">...</span>}
          </>
        )}
        {pages}
        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className="page-ellipsis">...</span>}
            <button onClick={() => setPage(totalPages)} className="page-button">{totalPages}</button>
          </>
        )}
        <button
          onClick={() => setPage(page + 1)}
          disabled={page === totalPages}
          className="page-button"
        >
          Next
        </button>
      </div>
    );
  };

  return (
    <div className="location-list">
      <div className="location-list-header">
        <h2>Locations</h2>
        <div className="location-controls">
          <input
            type="text"
            placeholder="Search locations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {error && (
        <div className="error-message">
          <p>Failed to load locations: {error}</p>
          <button onClick={fetchLocations} className="retry-button">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="loading-skeleton">
          <div className="skeleton-row"></div>
          <div className="skeleton-row"></div>
          <div className="skeleton-row"></div>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="locations-table">
              <thead>
                <tr>
                  <th onClick={() => handleSort('locationName')} className="sortable">
                    Location Name
                    {sortBy === 'locationName' && (
                      <span className="sort-indicator">{order === 'asc' ? ' ↑' : ' ↓'}</span>
                    )}
                  </th>
                  <th onClick={() => handleSort('scanCount')} className="sortable">
                    Scan Count
                    {sortBy === 'scanCount' && (
                      <span className="sort-indicator">{order === 'asc' ? ' ↑' : ' ↓'}</span>
                    )}
                  </th>
                  <th>Created Date</th>
                  <th>Last Scanned</th>
                </tr>
              </thead>
              <tbody>
                {locations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="no-data">
                      {debouncedSearch ? 'No locations found matching your search' : 'No locations yet'}
                    </td>
                  </tr>
                ) : (
                  locations.map((location) => (
                    <tr key={location.id}>
                      <td className="location-name">{location.locationName}</td>
                      <td className="scan-count">{location.scanCount.toLocaleString()}</td>
                      <td>{formatDate(location.createdAt)}</td>
                      <td>{formatDate(location.lastScannedAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {locations.length > 0 && (
            <div className="table-footer">
              <div className="results-info">
                Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, total)} of {total} locations
              </div>
              {totalPages > 1 && renderPagination()}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default LocationList;
