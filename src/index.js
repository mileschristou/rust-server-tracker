require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const serverRoutes = require('./routes/servers');
const ServerScraper = require('./services/scraper');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(express.json());

// Serve static files from React build
app.use(express.static(path.join(__dirname, '../client/build')));

// Simple in-memory cache
const cache = {
  data: {},
  set(key, value, ttlSeconds = 60) {
    this.data[key] = {
      value,
      expires: Date.now() + (ttlSeconds * 1000)
    };
  },
  get(key) {
    const item = this.data[key];
    if (!item) return null;
    if (Date.now() > item.expires) {
      delete this.data[key];
      return null;
    }
    return item.value;
  }
};

// Cache middleware for GET requests
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET') return next();

  const cacheKey = req.originalUrl;
  const cached = cache.get(cacheKey);

  if (cached) {
    return res.json(cached);
  }

  // Override res.json to cache the response
  const originalJson = res.json.bind(res);
  res.json = (data) => {
    cache.set(cacheKey, data, 60); // Cache for 60 seconds
    return originalJson(data);
  };

  next();
});

// Routes
app.use('/api', serverRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Manual scrape trigger (for testing)
app.post('/api/scrape', async (req, res) => {
  if (!process.env.BATTLEMETRICS_API_KEY) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  try {
    const scraper = new ServerScraper(process.env.BATTLEMETRICS_API_KEY);
    const result = await scraper.scrapeAndUpdate();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Catch-all route - serve React app for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  GET  /api/fresh?hours=24`);
  console.log(`  GET  /api/servers?sort=players&country=US`);
  console.log(`  GET  /api/server/:id`);
  console.log(`  GET  /api/stats`);
  console.log(`  POST /api/scrape`);
});

// Scheduled scraping (every 5 minutes)
if (process.env.BATTLEMETRICS_API_KEY) {
  const scraper = new ServerScraper(process.env.BATTLEMETRICS_API_KEY);

  cron.schedule('*/5 * * * *', async () => {
    try {
      await scraper.scrapeAndUpdate();
    } catch (err) {
      console.error('Scheduled scrape failed:', err.message);
    }
  });

  // Initial scrape on startup
  console.log('Running initial scrape...');
  scraper.scrapeAndUpdate().catch(err => {
    console.error('Initial scrape failed:', err.message);
  });
} else {
  console.warn('BATTLEMETRICS_API_KEY not set - scraping disabled');
}
