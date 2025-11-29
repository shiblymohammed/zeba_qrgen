# Design Document - QR Tracking System

## Overview

The QR Tracking System is a full-stack web application that enables administrators to generate location-specific QR codes, track scans in real-time, and analyze usage patterns through a comprehensive dashboard. The system follows a three-tier architecture with a React frontend, Node.js/Express backend, and PostgreSQL database.

### Key Design Principles

- **Simplicity First**: Functional UI over fancy design, focusing on usability
- **Scalability**: Architecture supports growth in locations and scan volume
- **Real-time Tracking**: Immediate capture and storage of scan events
- **Data Integrity**: Reliable persistence with proper error handling
- **Security**: Protected admin routes with JWT-based authentication

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        A[React Admin Dashboard]
        B[QR Code Scanner/User]
    end
    
    subgraph "Application Layer"
        C[Node.js/Express API Server]
        D[Authentication Middleware]
        E[QR Generation Service]
        F[Analytics Service]
    end
    
    subgraph "Data Layer"
        G[(PostgreSQL Database)]
        H[File Storage for QR Images]
    end
    
    A -->|HTTPS/REST API| C
    B -->|Scan QR Code| C
    C --> D
    C --> E
    C --> F
    D --> G
    E --> G
    E --> H
    F --> G
```

### Technology Stack

#### Frontend
- **React 18+**: Component-based UI framework
- **React Router v6**: Client-side routing
- **Axios**: HTTP client for API calls
- **Recharts or Chart.js**: Optional analytics visualizations
- **CSS Modules or Tailwind CSS**: Styling (simple, functional)

#### Backend
- **Node.js 18+ LTS**: Runtime environment
- **Express.js**: Web application framework
- **jsonwebtoken**: JWT authentication
- **bcrypt**: Password hashing
- **qrcode**: QR code generation library
- **uuid**: Unique identifier generation
- **cors**: Cross-origin resource sharing
- **helmet**: Security headers
- **express-rate-limit**: Rate limiting for scan endpoints

#### Database
- **PostgreSQL 14+**: Primary relational database
- **node-postgres (pg)**: PostgreSQL client for Node.js
- Alternative: **MongoDB** with Mongoose (if NoSQL preferred)

#### DevOps & Tools
- **Docker**: Containerization
- **Docker Compose**: Multi-container orchestration
- **dotenv**: Environment variable management
- **nodemon**: Development auto-reload
- **ESLint & Prettier**: Code quality

## Components and Interfaces

### Frontend Components

#### 1. Authentication Components
```
/src/components/auth/
├── LoginForm.jsx          # Login form with validation
├── PrivateRoute.jsx       # Protected route wrapper
└── AuthContext.jsx        # Authentication state management
```

**LoginForm Component Interface:**
```javascript
Props: None
State: { username, password, error, loading }
Methods:
  - handleSubmit(e): Authenticates user
  - validateForm(): Client-side validation
```

#### 2. Dashboard Components
```
/src/components/dashboard/
├── Dashboard.jsx          # Main dashboard container
├── StatsOverview.jsx      # Total scans, locations summary
├── LocationList.jsx       # Table of locations with scan counts
├── ScanLogs.jsx          # Time-based scan log viewer
└── ExportButton.jsx      # CSV export functionality
```

**Dashboard Component Interface:**
```javascript
Props: None
State: { stats, locations, logs, loading, filters }
Methods:
  - fetchDashboardData(): Loads all dashboard data
  - refreshStats(): Updates statistics
  - applyFilters(filters): Filters scan logs
```

#### 3. QR Code Management Components
```
/src/components/qr/
├── QRGenerator.jsx        # Form to create new QR codes
├── QRDisplay.jsx         # Display generated QR code
└── QRDownload.jsx        # Download button with image export
```

**QRGenerator Component Interface:**
```javascript
Props: { onGenerate }
State: { locationName, qrData, loading, error }
Methods:
  - handleGenerate(): Calls API to generate QR
  - validateLocationName(): Input validation
  - downloadQR(): Triggers image download
```

### Backend API Endpoints

#### Authentication Endpoints

```
POST /api/auth/login
Request Body: { username: string, password: string }
Response: { token: string, user: { id, username } }
Status Codes: 200 (success), 401 (invalid credentials), 400 (validation error)
```

```
POST /api/auth/logout
Headers: Authorization: Bearer <token>
Response: { message: string }
Status Codes: 200 (success), 401 (unauthorized)
```

#### QR Code Management Endpoints

```
POST /api/qr/generate
Headers: Authorization: Bearer <token>
Request Body: { locationName: string }
Response: {
  id: string,
  locationName: string,
  uniqueUrl: string,
  qrCodeImage: string (base64),
  createdAt: timestamp
}
Status Codes: 201 (created), 400 (validation error), 409 (duplicate location)
```

```
GET /api/qr/locations
Headers: Authorization: Bearer <token>
Query Params: ?page=1&limit=20&sortBy=scanCount&order=desc
Response: {
  locations: [{
    id: string,
    locationName: string,
    scanCount: number,
    createdAt: timestamp,
    lastScannedAt: timestamp
  }],
  pagination: { page, limit, total, totalPages }
}
Status Codes: 200 (success), 401 (unauthorized)
```

```
GET /api/qr/locations/:id
Headers: Authorization: Bearer <token>
Response: {
  id: string,
  locationName: string,
  uniqueUrl: string,
  scanCount: number,
  createdAt: timestamp,
  qrCodeImage: string (base64)
}
Status Codes: 200 (success), 404 (not found), 401 (unauthorized)
```

#### Scan Tracking Endpoints

```
GET /api/scan/:uniqueId
Headers: None (public endpoint)
Query Params: None
Response: HTML page or redirect
Side Effect: Records scan in database
Status Codes: 200 (success), 404 (invalid QR code)
```

```
GET /api/scans/logs
Headers: Authorization: Bearer <token>
Query Params: ?page=1&limit=50&locationId=xxx&startDate=xxx&endDate=xxx
Response: {
  logs: [{
    id: string,
    locationId: string,
    locationName: string,
    scannedAt: timestamp,
    userAgent: string,
    ipAddress: string
  }],
  pagination: { page, limit, total, totalPages }
}
Status Codes: 200 (success), 401 (unauthorized)
```

```
GET /api/scans/export
Headers: Authorization: Bearer <token>
Query Params: ?format=csv&locationId=xxx&startDate=xxx&endDate=xxx
Response: CSV file download
Status Codes: 200 (success), 401 (unauthorized)
```

#### Analytics Endpoints

```
GET /api/analytics/overview
Headers: Authorization: Bearer <token>
Response: {
  totalScans: number,
  totalLocations: number,
  mostScannedLocation: { id, name, scanCount },
  scansToday: number,
  scansThisWeek: number,
  scansThisMonth: number
}
Status Codes: 200 (success), 401 (unauthorized)
```

```
GET /api/analytics/trends
Headers: Authorization: Bearer <token>
Query Params: ?period=7d&locationId=xxx
Response: {
  data: [{
    date: string,
    scanCount: number
  }]
}
Status Codes: 200 (success), 401 (unauthorized)
```

### Backend Service Layer

#### QRService
```javascript
class QRService {
  async generateQRCode(locationName)
  async getLocationById(id)
  async getAllLocations(filters, pagination)
  async checkDuplicateLocation(locationName)
}
```

#### ScanService
```javascript
class ScanService {
  async recordScan(uniqueId, metadata)
  async getScanLogs(filters, pagination)
  async getScansByLocation(locationId)
  async exportScansToCSV(filters)
}
```

#### AnalyticsService
```javascript
class AnalyticsService {
  async getOverviewStats()
  async getTrendData(period, locationId)
  async getLocationRankings()
}
```

#### AuthService
```javascript
class AuthService {
  async login(username, password)
  async verifyToken(token)
  async hashPassword(password)
  async comparePassword(password, hash)
}
```

## Data Models

### Database Schema (PostgreSQL)

#### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP
);

CREATE INDEX idx_users_username ON users(username);
```

#### Locations Table
```sql
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_name VARCHAR(255) NOT NULL,
  unique_id VARCHAR(100) UNIQUE NOT NULL,
  unique_url TEXT NOT NULL,
  qr_code_path TEXT,
  scan_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID REFERENCES users(id),
  last_scanned_at TIMESTAMP
);

CREATE INDEX idx_locations_unique_id ON locations(unique_id);
CREATE INDEX idx_locations_scan_count ON locations(scan_count DESC);
CREATE INDEX idx_locations_created_at ON locations(created_at DESC);
```

#### Scans Table
```sql
CREATE TABLE scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  user_agent TEXT,
  ip_address VARCHAR(45),
  referrer TEXT,
  geo_country VARCHAR(2),
  geo_city VARCHAR(100)
);

CREATE INDEX idx_scans_location_id ON scans(location_id);
CREATE INDEX idx_scans_scanned_at ON scans(scanned_at DESC);
CREATE INDEX idx_scans_location_time ON scans(location_id, scanned_at DESC);
```

#### Sessions Table (Optional - for session management)
```sql
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
```

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ LOCATIONS : creates
    USERS ||--o{ SESSIONS : has
    LOCATIONS ||--o{ SCANS : receives
    
    USERS {
        uuid id PK
        varchar username UK
        varchar password_hash
        varchar email
        timestamp created_at
        timestamp last_login
    }
    
    LOCATIONS {
        uuid id PK
        varchar location_name
        varchar unique_id UK
        text unique_url
        text qr_code_path
        int scan_count
        timestamp created_at
        uuid created_by FK
        timestamp last_scanned_at
    }
    
    SCANS {
        uuid id PK
        uuid location_id FK
        timestamp scanned_at
        text user_agent
        varchar ip_address
        text referrer
        varchar geo_country
        varchar geo_city
    }
    
    SESSIONS {
        uuid id PK
        uuid user_id FK
        varchar token_hash
        timestamp expires_at
        timestamp created_at
    }
```

### Data Access Layer (Repository Pattern)

```javascript
// repositories/LocationRepository.js
class LocationRepository {
  async create(locationData)
  async findById(id)
  async findByUniqueId(uniqueId)
  async findAll(filters, pagination)
  async update(id, data)
  async incrementScanCount(id)
  async delete(id)
}

// repositories/ScanRepository.js
class ScanRepository {
  async create(scanData)
  async findByLocationId(locationId, pagination)
  async findAll(filters, pagination)
  async countByLocation(locationId)
  async countByDateRange(startDate, endDate)
}

// repositories/UserRepository.js
class UserRepository {
  async create(userData)
  async findById(id)
  async findByUsername(username)
  async update(id, data)
}
```

## User Flow Diagrams

### Admin Login Flow

```mermaid
sequenceDiagram
    participant Admin
    participant Frontend
    participant Backend
    participant Database
    
    Admin->>Frontend: Navigate to /login
    Frontend->>Admin: Display login form
    Admin->>Frontend: Enter credentials & submit
    Frontend->>Backend: POST /api/auth/login
    Backend->>Database: Query user by username
    Database->>Backend: Return user data
    Backend->>Backend: Verify password hash
    alt Valid credentials
        Backend->>Backend: Generate JWT token
        Backend->>Frontend: Return token & user data
        Frontend->>Frontend: Store token in localStorage
        Frontend->>Admin: Redirect to dashboard
    else Invalid credentials
        Backend->>Frontend: Return 401 error
        Frontend->>Admin: Display error message
    end
```

### QR Code Generation Flow

```mermaid
sequenceDiagram
    participant Admin
    participant Frontend
    participant Backend
    participant QRService
    participant Database
    participant FileSystem
    
    Admin->>Frontend: Click "Generate QR Code"
    Frontend->>Admin: Display location name form
    Admin->>Frontend: Enter location name & submit
    Frontend->>Backend: POST /api/qr/generate {locationName}
    Backend->>Backend: Validate JWT token
    Backend->>Database: Check for duplicate location
    alt Location exists
        Database->>Backend: Return existing location
        Backend->>Frontend: Return 409 conflict
        Frontend->>Admin: Show duplicate warning
    else New location
        Backend->>Backend: Generate unique ID (UUID)
        Backend->>Backend: Create unique URL
        Backend->>QRService: Generate QR code image
        QRService->>FileSystem: Save QR image (optional)
        QRService->>Backend: Return base64 image
        Backend->>Database: Insert location record
        Database->>Backend: Confirm insertion
        Backend->>Frontend: Return location data + QR image
        Frontend->>Admin: Display QR code with download button
    end
```

### QR Code Scan Flow

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant Backend
    participant Database
    
    User->>Browser: Scan QR code with phone
    Browser->>Backend: GET /api/scan/{uniqueId}
    Backend->>Database: Find location by uniqueId
    alt Location found
        Database->>Backend: Return location data
        Backend->>Backend: Extract metadata (IP, user agent)
        Backend->>Database: INSERT scan record
        Backend->>Database: INCREMENT location.scan_count
        Database->>Backend: Confirm updates
        Backend->>Browser: Return success page or redirect
        Browser->>User: Display confirmation
    else Location not found
        Database->>Backend: Return null
        Backend->>Browser: Return 404 error page
        Browser->>User: Display "Invalid QR Code"
    end
```

### Dashboard Analytics Flow

```mermaid
sequenceDiagram
    participant Admin
    participant Frontend
    participant Backend
    participant Database
    
    Admin->>Frontend: Navigate to dashboard
    Frontend->>Backend: GET /api/analytics/overview
    Frontend->>Backend: GET /api/qr/locations
    Frontend->>Backend: GET /api/scans/logs
    
    par Fetch Overview Stats
        Backend->>Database: Query total scans
        Backend->>Database: Query total locations
        Backend->>Database: Query most scanned location
        Database->>Backend: Return aggregated data
        Backend->>Frontend: Return overview stats
    and Fetch Locations
        Backend->>Database: Query locations with scan counts
        Database->>Backend: Return location list
        Backend->>Frontend: Return locations array
    and Fetch Recent Logs
        Backend->>Database: Query recent scans
        Database->>Backend: Return scan logs
        Backend->>Frontend: Return logs array
    end
    
    Frontend->>Admin: Render dashboard with all data
```

### Export Logs Flow

```mermaid
sequenceDiagram
    participant Admin
    participant Frontend
    participant Backend
    participant Database
    
    Admin->>Frontend: Click "Export Logs"
    Frontend->>Admin: Show export options (date range, location filter)
    Admin->>Frontend: Select filters & confirm
    Frontend->>Backend: GET /api/scans/export?filters
    Backend->>Backend: Validate JWT token
    Backend->>Database: Query scans with filters
    Database->>Backend: Return filtered scan data
    Backend->>Backend: Convert to CSV format
    Backend->>Frontend: Stream CSV file
    Frontend->>Admin: Trigger file download
```

## Error Handling

### Frontend Error Handling Strategy

1. **Network Errors**: Display toast notifications with retry options
2. **Validation Errors**: Inline form validation with clear messages
3. **Authentication Errors**: Redirect to login and clear stored tokens
4. **Server Errors**: User-friendly messages with error codes for support

```javascript
// Example error handling wrapper
const apiCall = async (request) => {
  try {
    const response = await request();
    return { data: response.data, error: null };
  } catch (error) {
    if (error.response) {
      // Server responded with error status
      return { data: null, error: error.response.data };
    } else if (error.request) {
      // Request made but no response
      return { data: null, error: { message: 'Network error' } };
    } else {
      // Something else happened
      return { data: null, error: { message: error.message } };
    }
  }
};
```

### Backend Error Handling Strategy

1. **Centralized Error Middleware**: Catch all errors and format responses
2. **Custom Error Classes**: Specific error types for different scenarios
3. **Logging**: Detailed error logs for debugging
4. **Graceful Degradation**: System continues operating when possible

```javascript
// Custom error classes
class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.statusCode = 400;
    this.name = 'ValidationError';
  }
}

class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.statusCode = 404;
    this.name = 'NotFoundError';
  }
}

// Error handling middleware
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  console.error(`[ERROR] ${err.name}: ${message}`, err.stack);
  
  res.status(statusCode).json({
    error: {
      message,
      type: err.name,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
};
```

### Database Error Handling

1. **Connection Pooling**: Automatic reconnection on connection loss
2. **Transaction Rollback**: Atomic operations with proper rollback
3. **Constraint Violations**: Meaningful messages for unique/foreign key errors
4. **Query Timeouts**: Prevent long-running queries from blocking

```javascript
// Transaction example with error handling
const createLocationWithTransaction = async (locationData) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    const location = await client.query(
      'INSERT INTO locations (...) VALUES (...) RETURNING *',
      [...]
    );
    
    await client.query('COMMIT');
    return location.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
```

## Testing Strategy

### Unit Testing

**Frontend (Jest + React Testing Library)**
- Component rendering tests
- User interaction tests
- State management tests
- API call mocking

**Backend (Jest + Supertest)**
- Service layer logic tests
- Repository CRUD operations
- Utility function tests
- Authentication logic tests

### Integration Testing

**API Endpoint Tests**
- Request/response validation
- Authentication middleware
- Database interactions
- Error handling scenarios

**Database Tests**
- Schema validation
- Query performance
- Transaction integrity
- Constraint enforcement

### End-to-End Testing (Optional)

**Cypress or Playwright**
- Complete user workflows
- QR generation and download
- Scan tracking verification
- Dashboard data display

### Test Coverage Goals

- Unit Tests: 80%+ coverage
- Integration Tests: Critical paths covered
- E2E Tests: Main user journeys

## Security Considerations

### Authentication & Authorization

1. **Password Security**
   - Bcrypt hashing with salt rounds ≥ 10
   - Password complexity requirements
   - Account lockout after failed attempts

2. **JWT Token Security**
   - Short expiration times (1-2 hours)
   - Refresh token mechanism
   - Token stored in httpOnly cookies (alternative to localStorage)
   - Token blacklisting on logout

3. **Session Management**
   - Secure session storage
   - Automatic timeout after inactivity
   - Single sign-on prevention (optional)

### API Security

1. **Rate Limiting**
   - Scan endpoint: 100 requests/minute per IP
   - Auth endpoint: 5 requests/minute per IP
   - Admin endpoints: 1000 requests/hour per user

2. **Input Validation**
   - Sanitize all user inputs
   - Validate data types and formats
   - Prevent SQL injection with parameterized queries
   - Prevent XSS with output encoding

3. **CORS Configuration**
   - Whitelist specific origins
   - Restrict allowed methods
   - Credential handling

4. **Security Headers (Helmet.js)**
   - Content Security Policy
   - X-Frame-Options
   - X-Content-Type-Options
   - Strict-Transport-Security

### Data Privacy

1. **IP Address Handling**
   - Hash or anonymize IP addresses
   - GDPR compliance considerations
   - Data retention policies

2. **User Agent Storage**
   - Store only necessary information
   - Regular data cleanup

## Performance Optimization

### Database Optimization

1. **Indexing Strategy**
   - Index on frequently queried columns
   - Composite indexes for common query patterns
   - Regular index maintenance

2. **Query Optimization**
   - Use EXPLAIN ANALYZE for slow queries
   - Implement pagination for large datasets
   - Aggregate queries for analytics

3. **Connection Pooling**
   - Configure appropriate pool size
   - Monitor connection usage
   - Handle connection timeouts

### Caching Strategy

1. **Application-Level Caching**
   - Cache dashboard statistics (5-minute TTL)
   - Cache location list (1-minute TTL)
   - Invalidate on data changes

2. **Database Query Caching**
   - PostgreSQL query result caching
   - Materialized views for complex analytics

### Frontend Optimization

1. **Code Splitting**
   - Lazy load dashboard components
   - Route-based code splitting

2. **Asset Optimization**
   - Compress QR code images
   - Optimize bundle size
   - Use CDN for static assets (optional)

## Deployment Architecture

### Development Environment

```
docker-compose.yml
├── frontend (React dev server on port 3000)
├── backend (Node.js with nodemon on port 5000)
└── database (PostgreSQL on port 5432)
```

### Production Environment

```
Cloud Infrastructure (AWS/GCP/Azure)
├── Frontend: Static hosting (S3 + CloudFront / Vercel / Netlify)
├── Backend: Container service (ECS / Cloud Run / App Service)
├── Database: Managed PostgreSQL (RDS / Cloud SQL / Azure Database)
└── Load Balancer: HTTPS termination and routing
```

### Environment Variables

```bash
# Backend .env
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://user:pass@host:5432/qrtracking
JWT_SECRET=your-secret-key-here
JWT_EXPIRATION=2h
FRONTEND_URL=https://yourdomain.com
QR_CODE_BASE_URL=https://api.yourdomain.com/scan

# Frontend .env
REACT_APP_API_URL=https://api.yourdomain.com
```

## Optional Advanced Features

### 1. Geographic Heat Map

**Implementation:**
- Integrate IP geolocation service (MaxMind GeoIP2)
- Store latitude/longitude with scans
- Use Leaflet.js or Google Maps for visualization
- Display heat map overlay on dashboard

### 2. Analytics Charts

**Implementation:**
- Use Recharts or Chart.js
- Line charts for scan trends over time
- Bar charts for location comparisons
- Pie charts for scan distribution

### 3. Real-time Dashboard Updates

**Implementation:**
- WebSocket connection (Socket.io)
- Push scan events to connected admins
- Live counter updates
- Toast notifications for new scans

### 4. QR Code Customization

**Implementation:**
- Custom colors and logos
- Different QR code sizes
- Error correction levels
- Branded QR codes

### 5. Multi-tenant Support

**Implementation:**
- Organization/tenant table
- Tenant-specific admin accounts
- Data isolation per tenant
- Tenant-specific branding

### 6. Mobile App for Admins

**Implementation:**
- React Native app
- Push notifications for scans
- Quick QR generation
- Offline mode with sync

## Build Steps Summary

### Phase 1: Project Setup
1. Initialize Git repository
2. Set up Node.js backend with Express
3. Set up React frontend with Create React App
4. Configure Docker and Docker Compose
5. Set up PostgreSQL database

### Phase 2: Backend Development
1. Implement database schema and migrations
2. Create repository layer (data access)
3. Implement service layer (business logic)
4. Build authentication system
5. Create QR generation endpoints
6. Implement scan tracking endpoints
7. Build analytics endpoints
8. Add error handling middleware
9. Implement rate limiting and security

### Phase 3: Frontend Development
1. Set up routing and navigation
2. Build authentication UI (login form)
3. Create QR generation interface
4. Build dashboard with statistics
5. Implement location list view
6. Create scan logs viewer
7. Add export functionality
8. Implement error handling and loading states

### Phase 4: Integration & Testing
1. Connect frontend to backend APIs
2. Test authentication flow
3. Test QR generation and download
4. Test scan tracking
5. Test dashboard data display
6. Test export functionality
7. Perform security testing
8. Load testing for scan endpoint

### Phase 5: Deployment
1. Build production Docker images
2. Set up cloud infrastructure
3. Configure environment variables
4. Deploy database with migrations
5. Deploy backend service
6. Deploy frontend static files
7. Configure domain and SSL
8. Set up monitoring and logging

### Phase 6: Optional Enhancements
1. Add analytics visualizations
2. Implement geographic tracking
3. Add real-time updates
4. Create mobile app
5. Implement multi-tenant support

## Conclusion

This design provides a complete blueprint for building a production-ready QR tracking system. The architecture is scalable, secure, and maintainable, with clear separation of concerns and well-defined interfaces. The system can start with core features and progressively add advanced capabilities as needed.
