# Implementation Plan - QR Tracking System

This implementation plan breaks down the QR Tracking System into discrete, manageable coding tasks. Each task builds incrementally on previous work, following test-driven development principles where appropriate. All context documents (requirements and design) will be available during implementation.

## Task List

- [x] 1. Initialize project structure and dependencies






  - Create root directory with separate `frontend/` and `backend/` folders
  - Initialize Node.js backend with `npm init` and install Express, pg, bcrypt, jsonwebtoken, qrcode, uuid, cors, helmet, dotenv, express-rate-limit
  - Initialize React frontend with Create React App or Vite
  - Install frontend dependencies: react-router-dom, axios
  - Create `.env.example` files for both frontend and backend with required environment variables
  - Set up `.gitignore` files to exclude node_modules and .env files
  - Create `docker-compose.yml` for PostgreSQL database container
  - _Requirements: 9.1, 9.2_

- [x] 2. Set up database schema and connection







  - [x] 2.1 Create database connection module


    - Write `backend/src/config/database.js` with PostgreSQL connection pool configuration
    - Implement connection error handling and retry logic
    - Export pool instance for use across the application
    - _Requirements: 9.1, 9.2, 9.3_
  - [x] 2.2 Create SQL migration files


    - Write `backend/migrations/001_create_users_table.sql` with users table schema
    - Write `backend/migrations/002_create_locations_table.sql` with locations table schema and indexes
    - Write `backend/migrations/003_create_scans_table.sql` with scans table schema and indexes
    - Write `backend/migrations/004_create_sessions_table.sql` with sessions table schema (optional)
    - _Requirements: 9.1, 1.4_
  - [x] 2.3 Create migration runner script


    - Write `backend/src/scripts/runMigrations.js` to execute SQL migration files in order
    - Add error handling for failed migrations
    - _Requirements: 9.1, 9.2_
  - [x] 2.4 Create seed data script


    - Write `backend/src/scripts/seedData.js` to create initial admin user
    - Hash default admin password using bcrypt
    - _Requirements: 1.1, 1.2_

- [x] 3. Implement authentication system






  - [x] 3.1 Create User repository

    - Write `backend/src/repositories/UserRepository.js` with methods: create, findById, findByUsername, update
    - Implement parameterized queries to prevent SQL injection
    - _Requirements: 1.1, 1.2, 1.3, 9.3_

  - [x] 3.2 Create AuthService

    - Write `backend/src/services/AuthService.js` with methods: login, verifyToken, hashPassword, comparePassword
    - Implement JWT token generation with configurable expiration
    - Implement bcrypt password hashing with salt rounds
    - _Requirements: 1.2, 1.3, 1.4_

  - [x] 3.3 Create authentication middleware

    - Write `backend/src/middleware/auth.js` to verify JWT tokens on protected routes
    - Extract user information from token and attach to request object
    - Handle invalid/expired tokens with appropriate error responses
    - _Requirements: 1.4, 1.5_

  - [x] 3.4 Create authentication routes

    - Write `backend/src/routes/auth.js` with POST /api/auth/login and POST /api/auth/logout endpoints
    - Implement request validation for login credentials
    - Return JWT token and user data on successful login
    - _Requirements: 1.1, 1.2, 1.3_
  - [x]  3.5 Write authentication tests






    - Create unit tests for AuthService methods (password hashing, token generation)
    - Create integration tests for login endpoint with valid/invalid credentials
    - Test authentication middleware with valid/invalid/expired tokens
    - _Requirements: 1.2, 1.3, 1.4_

- [x] 4. Implement QR code generation functionality






  - [x] 4.1 Create Location repository

    - Write `backend/src/repositories/LocationRepository.js` with methods: create, findById, findByUniqueId, findAll, update, incrementScanCount, delete
    - Implement pagination support in findAll method
    - Add filtering and sorting capabilities
    - _Requirements: 2.1, 2.5, 6.1, 6.2_

  - [x] 4.2 Create QRService

    - Write `backend/src/services/QRService.js` with methods: generateQRCode, getLocationById, getAllLocations, checkDuplicateLocation
    - Implement unique ID generation using uuid library
    - Implement QR code image generation using qrcode library (return base64 string)
    - Create unique URL format: `${QR_CODE_BASE_URL}/scan/${uniqueId}`
    - _Requirements: 2.1, 2.2, 2.3, 2.6_
  - [x] 4.3 Create QR code routes


    - Write `backend/src/routes/qr.js` with POST /api/qr/generate, GET /api/qr/locations, GET /api/qr/locations/:id endpoints
    - Apply authentication middleware to all routes
    - Implement request validation for location name (required, max length)
    - Handle duplicate location names with 409 status code
    - _Requirements: 2.1, 2.2, 2.5, 2.6_
  - [x]  4.4 Write QR generation tests













    - Create unit tests for QRService methods (unique ID generation, duplicate checking)
    - Create integration tests for QR generation endpoint
    - Test duplicate location handling
    - Verify QR code image is valid base64 string
    - _Requirements: 2.1, 2.2, 2.6_

- [x] 5. Implement scan tracking functionality




  - [x] 5.1 Create Scan repository


    - Write `backend/src/repositories/ScanRepository.js` with methods: create, findByLocationId, findAll, countByLocation, countByDateRange
    - Implement pagination for findAll and findByLocationId
    - Add date range filtering capabilities
    - _Requirements: 4.2, 4.3, 7.1, 7.2_
  - [x] 5.2 Create ScanService


    - Write `backend/src/services/ScanService.js` with methods: recordScan, getScanLogs, getScansByLocation, exportScansToCSV
    - Implement metadata extraction (user agent, IP address, referrer)
    - Implement CSV export with proper formatting and headers
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 8.2, 8.3, 8.4_
  - [x] 5.3 Create scan tracking route


    - Write `backend/src/routes/scan.js` with GET /api/scan/:uniqueId endpoint (public, no auth required)
    - Look up location by uniqueId
    - Record scan with metadata in database transaction
    - Increment location scan_count atomically
    - Update location last_scanned_at timestamp
    - Return HTML success page or redirect to configured URL
    - Handle invalid uniqueId with 404 error page
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.6_
  - [x] 5.4 Add rate limiting to scan endpoint


    - Implement express-rate-limit middleware for scan endpoint (100 requests/minute per IP)
    - Return 429 status code when rate limit exceeded
    - _Requirements: 4.2, 10.2_
  - [ ]*  5.5 Write scan tracking tests
    - Create unit tests for ScanService methods
    - Create integration tests for scan endpoint with valid/invalid uniqueId
    - Test scan count increment and timestamp update
    - Test rate limiting behavior
    - _Requirements: 4.2, 4.3, 4.4_

- [x] 6. Implement analytics and dashboard data endpoints




  - [x] 6.1 Create AnalyticsService


    - Write `backend/src/services/AnalyticsService.js` with methods: getOverviewStats, getTrendData, getLocationRankings
    - Implement aggregation queries for total scans, total locations, most scanned location
    - Implement time-based grouping for trend data (daily, weekly, monthly)
    - _Requirements: 5.1, 5.2, 5.3, 6.3_
  - [x] 6.2 Create analytics routes


    - Write `backend/src/routes/analytics.js` with GET /api/analytics/overview and GET /api/analytics/trends endpoints
    - Apply authentication middleware
    - Implement query parameter validation for trend period
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [x] 6.3 Create scan logs routes


    - Write `backend/src/routes/scans.js` with GET /api/scans/logs and GET /api/scans/export endpoints
    - Apply authentication middleware
    - Implement filtering by locationId, startDate, endDate
    - Implement pagination for logs endpoint
    - Return CSV file with proper headers for export endpoint
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_
  - [ ]*  6.4 Write analytics tests
    - Create unit tests for AnalyticsService aggregation methods
    - Create integration tests for analytics endpoints
    - Test filtering and pagination on scan logs endpoint
    - Test CSV export format and content
    - _Requirements: 5.1, 5.2, 7.1, 8.2_

- [x] 7. Set up backend server and middleware




  - [x] 7.1 Create Express server configuration


    - Write `backend/src/app.js` to configure Express app with middleware: cors, helmet, express.json, express-rate-limit
    - Configure CORS to allow frontend origin
    - Set up security headers with helmet
    - Apply global rate limiting (1000 requests/hour per IP for admin endpoints)
    - _Requirements: 9.2, 10.1, 10.2_
  - [x] 7.2 Create centralized error handling middleware


    - Write `backend/src/middleware/errorHandler.js` to catch and format all errors
    - Create custom error classes: ValidationError, NotFoundError, UnauthorizedError
    - Log errors with stack traces in development mode
    - Return consistent error response format
    - _Requirements: 9.2, 10.1, 10.2, 10.3, 10.4, 10.5_
  - [x] 7.3 Register all routes


    - Import and register auth, qr, scan, scans, and analytics routes in app.js
    - Set up route prefixes (/api/auth, /api/qr, /api/scan, /api/scans, /api/analytics)
    - Add 404 handler for undefined routes
    - _Requirements: All API requirements_
  - [x] 7.4 Create server entry point


    - Write `backend/src/server.js` to start Express server on configured port
    - Add graceful shutdown handling for database connections
    - Log server startup information
    - _Requirements: 9.1, 9.2_

- [x] 8. Build React frontend authentication





  - [x] 8.1 Create authentication context


    - Write `frontend/src/contexts/AuthContext.jsx` to manage authentication state
    - Implement login, logout, and token storage in localStorage
    - Provide authentication state to entire app via Context API
    - _Requirements: 1.2, 1.4_
  - [x] 8.2 Create API client utility


    - Write `frontend/src/utils/api.js` with axios instance configured with base URL
    - Add request interceptor to attach JWT token to all requests
    - Add response interceptor to handle 401 errors and redirect to login
    - Implement error handling wrapper function
    - _Requirements: 1.5, 10.1, 10.2_
  - [x] 8.3 Create LoginForm component


    - Write `frontend/src/components/auth/LoginForm.jsx` with username and password inputs
    - Implement form validation (required fields)
    - Call login API endpoint on form submission
    - Display error messages for failed login attempts
    - Redirect to dashboard on successful login
    - _Requirements: 1.1, 1.2, 1.3, 10.3_
  - [x] 8.4 Create PrivateRoute component


    - Write `frontend/src/components/auth/PrivateRoute.jsx` to protect authenticated routes
    - Check authentication state from AuthContext
    - Redirect to login page if not authenticated
    - _Requirements: 1.5_
  - [x] 8.5 Set up React Router


    - Write `frontend/src/App.jsx` with routes: /login (public), /dashboard (private), /qr/generate (private)
    - Wrap private routes with PrivateRoute component
    - Implement navigation header with logout button
    - _Requirements: 1.1, 1.5_

- [x] 9. Build QR code generation interface




  - [x] 9.1 Create QRGenerator component


    - Write `frontend/src/components/qr/QRGenerator.jsx` with location name input form
    - Implement form validation (required, max length)
    - Call POST /api/qr/generate endpoint on form submission
    - Display loading state during API call
    - Handle and display error messages (validation errors, duplicate location)
    - _Requirements: 2.1, 2.6, 10.3_
  - [x] 9.2 Create QRDisplay component


    - Write `frontend/src/components/qr/QRDisplay.jsx` to display generated QR code image
    - Show location name and unique URL
    - Display QR code image from base64 string
    - Show creation timestamp
    - _Requirements: 2.4_
  - [x] 9.3 Create QRDownload component


    - Write `frontend/src/components/qr/QRDownload.jsx` with download button
    - Convert base64 image to downloadable file
    - Set filename to include location name (e.g., "qr-code-location-name.png")
    - Trigger browser download on button click
    - _Requirements: 3.1, 3.2, 3.3, 3.4_
  - [x] 9.4 Create QR generation page


    - Write `frontend/src/pages/QRGeneratePage.jsx` to compose QRGenerator, QRDisplay, and QRDownload components
    - Manage state for generated QR code data
    - Show QRDisplay and QRDownload only after successful generation
    - Provide "Generate Another" button to reset form
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2_

- [x] 10. Build admin dashboard interface






  - [x] 10.1 Create StatsOverview component

    - Write `frontend/src/components/dashboard/StatsOverview.jsx` to display overview statistics
    - Call GET /api/analytics/overview endpoint
    - Display total scans, total locations, most scanned location in card layout
    - Show loading skeleton while fetching data
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 10.2 Create LocationList component

    - Write `frontend/src/components/dashboard/LocationList.jsx` to display locations table
    - Call GET /api/qr/locations endpoint with pagination
    - Display columns: location name, scan count, created date, last scanned date
    - Implement sorting by scan count or name
    - Implement search/filter input
    - Add pagination controls (previous, next, page numbers)
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 10.3 Create ScanLogs component

    - Write `frontend/src/components/dashboard/ScanLogs.jsx` to display scan logs table
    - Call GET /api/scans/logs endpoint with pagination and filters
    - Display columns: location name, timestamp, user agent, IP address
    - Implement date range filter (start date, end date)
    - Implement location filter dropdown
    - Add pagination controls
    - Format timestamps in human-readable format
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 10.4 Create ExportButton component

    - Write `frontend/src/components/dashboard/ExportButton.jsx` with export functionality
    - Call GET /api/scans/export endpoint with current filters
    - Trigger CSV file download
    - Show loading state during export
    - Display success/error messages
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

  - [x] 10.5 Create Dashboard page

    - Write `frontend/src/pages/DashboardPage.jsx` to compose all dashboard components
    - Arrange components in responsive layout: StatsOverview at top, LocationList and ScanLogs below
    - Add refresh button to reload all data
    - Implement error boundary for component errors
    - _Requirements: 5.1, 5.2, 5.3, 6.1, 6.2, 7.1, 8.1_

- [x] 11. Add styling and responsive design





  - [x] 11.1 Create global styles


    - Write `frontend/src/styles/global.css` with base styles, typography, and color variables
    - Set up simple, functional design system (no fancy UI needed)
    - Ensure good contrast and readability
    - _Requirements: All frontend requirements_


  - [x] 11.2 Style authentication components





    - Add CSS for LoginForm with centered layout
    - Style form inputs, buttons, and error messages


    - Ensure mobile responsiveness
    - _Requirements: 1.1, 1.3_
  - [x] 11.3 Style QR generation components





    - Add CSS for QRGenerator form layout



    - Style QRDisplay with centered QR code image
    - Style QRDownload button
    - Ensure QR code is clearly visible and properly sized
    - _Requirements: 2.1, 2.4, 3.1_
  - [x] 11.4 Style dashboard components





    - Add CSS for StatsOverview card layout
    - Style LocationList and ScanLogs tables with proper spacing
    - Style pagination controls and filter inputs
    - Ensure tables are scrollable on small screens
    - Add hover effects for interactive elements
    - _Requirements: 5.1, 6.1, 7.1_

- [ ] 12. Implement Docker containerization
  - [ ] 12.1 Create backend Dockerfile
    - Write `backend/Dockerfile` with Node.js base image
    - Copy package files and install dependencies
    - Copy source code and set up working directory
    - Expose backend port
    - Set CMD to start server
    - _Requirements: 9.1_
  - [ ] 12.2 Create frontend Dockerfile
    - Write `frontend/Dockerfile` with multi-stage build (build stage + nginx serve stage)
    - Build React app in first stage
    - Serve static files with nginx in second stage
    - Expose port 80
    - _Requirements: All frontend requirements_
  - [ ] 12.3 Update docker-compose.yml
    - Add backend service with build context and environment variables
    - Add frontend service with build context
    - Configure PostgreSQL service with volume for data persistence
    - Set up network for service communication
    - Add health checks for services
    - _Requirements: 9.1, 9.2_
  - [ ] 12.4 Create docker-compose commands documentation
    - Write `README.md` with instructions to start services: `docker-compose up -d`
    - Document how to run migrations: `docker-compose exec backend npm run migrate`
    - Document how to seed data: `docker-compose exec backend npm run seed`
    - Document how to view logs: `docker-compose logs -f`
    - _Requirements: All requirements_

- [ ] 13. Add environment configuration and documentation
  - [ ] 13.1 Create environment variable documentation
    - Update `backend/.env.example` with all required variables and descriptions
    - Update `frontend/.env.example` with all required variables and descriptions
    - Document default values and security considerations
    - _Requirements: 9.1, 9.2_
  - [ ] 13.2 Create comprehensive README
    - Write project overview and features list
    - Document technology stack
    - Add setup instructions (prerequisites, installation, configuration)
    - Add usage instructions (starting services, accessing admin panel, generating QR codes)
    - Document API endpoints with examples
    - Add troubleshooting section
    - _Requirements: All requirements_
  - [ ] 13.3 Create API documentation
    - Write `backend/API.md` with detailed endpoint documentation
    - Include request/response examples for each endpoint
    - Document authentication requirements
    - Document error responses
    - _Requirements: All API requirements_

- [ ] 14. Integration testing and bug fixes
  - [ ] 14.1 Test complete user flows
    - Test admin login flow end-to-end
    - Test QR code generation, display, and download flow
    - Test QR code scanning and tracking flow (use phone or QR scanner app)
    - Test dashboard data display with multiple locations and scans
    - Test log filtering and export functionality
    - _Requirements: All requirements_
  - [ ] 14.2 Test error scenarios
    - Test invalid login credentials
    - Test duplicate location name handling
    - Test invalid QR code scan (non-existent uniqueId)
    - Test network errors and API failures
    - Test rate limiting on scan endpoint
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_
  - [ ] 14.3 Test edge cases
    - Test with empty database (no locations, no scans)
    - Test with large datasets (pagination, performance)
    - Test concurrent scans of same QR code
    - Test special characters in location names
    - Test date range filters with various inputs
    - _Requirements: 6.3, 6.4, 7.3, 7.4, 9.3_
  - [ ] 14.4 Fix identified bugs
    - Address any issues found during testing
    - Verify fixes with additional tests
    - Update documentation if behavior changes
    - _Requirements: All requirements_

- [ ] 15. Performance optimization and final polish
  - [ ] 15.1 Optimize database queries
    - Review and optimize slow queries using EXPLAIN ANALYZE
    - Ensure all indexes are properly utilized
    - Add missing indexes if needed
    - _Requirements: 9.4_
  - [ ] 15.2 Add loading states and user feedback
    - Ensure all async operations show loading indicators
    - Add success messages for completed actions (QR generated, logs exported)
    - Improve error messages with actionable guidance
    - _Requirements: 10.1, 10.2, 10.3_
  - [ ] 15.3 Implement input validation improvements
    - Add client-side validation for all forms
    - Ensure consistent validation between frontend and backend
    - Display validation errors inline with form fields
    - _Requirements: 10.3_
  - [ ] 15.4 Add security enhancements
    - Implement rate limiting on auth endpoints (5 requests/minute per IP)
    - Add CSRF protection if using cookies
    - Ensure all sensitive data is properly sanitized
    - Review and update security headers
    - _Requirements: 1.3, 10.2_
  - [ ] 15.5 Final code review and cleanup
    - Remove console.logs and debug code
    - Ensure consistent code formatting
    - Add comments for complex logic
    - Update all documentation to reflect final implementation
    - _Requirements: All requirements_

## Notes

- Each task should be completed and verified before moving to the next
- Tasks marked with * are optional testing tasks that can be skipped for MVP
- All tasks reference specific requirements from the requirements document
- The implementation follows a bottom-up approach: database → backend services → API routes → frontend components → integration
- Testing is integrated throughout but marked as optional to allow for faster MVP delivery
- The final tasks focus on polish, optimization, and production readiness

## Getting Started

To begin implementation, start with Task 1 to set up the project structure. Each subsequent task builds on the previous work, ensuring a solid foundation at each step. The requirements and design documents provide all necessary context for implementation decisions.
