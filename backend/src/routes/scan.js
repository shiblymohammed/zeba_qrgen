import express from 'express';
import rateLimit from 'express-rate-limit';
import ScanService from '../services/ScanService.js';

const router = express.Router();

// Rate limiter for scan endpoint: 100 requests per minute per IP
const scanRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: {
      message: 'Too many scan requests from this IP, please try again later.',
      type: 'RateLimitError'
    }
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res) => {
    res.status(429).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Too Many Requests</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background-color: #f5f5f5;
          }
          .container {
            text-align: center;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            max-width: 500px;
          }
          h1 {
            color: #e67e22;
            margin-bottom: 1rem;
          }
          p {
            color: #555;
            line-height: 1.6;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Too Many Requests</h1>
          <p>You have made too many scan requests. Please wait a moment and try again.</p>
        </div>
      </body>
      </html>
    `);
  }
});

/**
 * GET /api/scan/:uniqueId
 * Public endpoint to track QR code scans
 * No authentication required
 * Rate limited to 100 requests per minute per IP
 */
router.get('/:uniqueId', scanRateLimiter, async (req, res) => {
  try {
    const { uniqueId } = req.params;

    // Validate uniqueId format (basic UUID check)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(uniqueId)) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Invalid QR Code</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              margin: 0;
              background-color: #f5f5f5;
            }
            .container {
              text-align: center;
              padding: 2rem;
              background: white;
              border-radius: 8px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
              max-width: 500px;
            }
            h1 {
              color: #e74c3c;
              margin-bottom: 1rem;
            }
            p {
              color: #555;
              line-height: 1.6;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Invalid QR Code</h1>
            <p>The QR code you scanned is not valid. Please check the code and try again.</p>
          </div>
        </body>
        </html>
      `);
    }

    // Extract metadata from request
    const metadata = {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip || req.connection.remoteAddress,
      referrer: req.get('referrer') || req.get('referer')
    };

    // Record scan in database (includes location lookup and scan count increment)
    const result = await ScanService.recordScan(uniqueId, metadata);

    // Check if there's a custom redirect URL configured
    const redirectUrl = process.env.SCAN_REDIRECT_URL;
    
    if (redirectUrl) {
      // Redirect to custom URL
      return res.redirect(redirectUrl);
    }

    // Return success HTML page
    return res.status(200).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Scan Successful</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background-color: #f5f5f5;
          }
          .container {
            text-align: center;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            max-width: 500px;
          }
          h1 {
            color: #27ae60;
            margin-bottom: 1rem;
          }
          p {
            color: #555;
            line-height: 1.6;
          }
          .location-name {
            font-weight: bold;
            color: #2c3e50;
            font-size: 1.2rem;
            margin: 1rem 0;
          }
          .checkmark {
            font-size: 4rem;
            color: #27ae60;
            margin-bottom: 1rem;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="checkmark">✓</div>
          <h1>Scan Successful!</h1>
          <p class="location-name">${result.location.location_name}</p>
          <p>Your visit has been recorded. Thank you!</p>
        </div>
      </body>
      </html>
    `);

  } catch (error) {
    // Handle location not found error
    if (error.statusCode === 404) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>QR Code Not Found</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              margin: 0;
              background-color: #f5f5f5;
            }
            .container {
              text-align: center;
              padding: 2rem;
              background: white;
              border-radius: 8px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
              max-width: 500px;
            }
            h1 {
              color: #e74c3c;
              margin-bottom: 1rem;
            }
            p {
              color: #555;
              line-height: 1.6;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>QR Code Not Found</h1>
            <p>The QR code you scanned does not exist in our system. It may have been deleted or is no longer valid.</p>
          </div>
        </body>
        </html>
      `);
    }

    // Handle other errors
    console.error('Scan tracking error:', error);
    return res.status(500).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Error</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background-color: #f5f5f5;
          }
          .container {
            text-align: center;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            max-width: 500px;
          }
          h1 {
            color: #e74c3c;
            margin-bottom: 1rem;
          }
          p {
            color: #555;
            line-height: 1.6;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Something Went Wrong</h1>
          <p>An error occurred while processing your scan. Please try again later.</p>
        </div>
      </body>
      </html>
    `);
  }
});

export default router;
