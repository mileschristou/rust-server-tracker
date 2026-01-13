const express = require('express');
const db = require('../db/pool');
const AISearchService = require('../services/aiSearch');

const router = express.Router();

// GET /api/fresh - Get recently wiped servers
router.get('/fresh', async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const limit = parseInt(req.query.limit) || 100;

    const stmt = db.prepare(`
      SELECT * FROM servers
      WHERE last_wipe > datetime('now', '-${hours} hours')
      ORDER BY last_wipe DESC
      LIMIT ?
    `);
    const rows = stmt.all(limit);

    res.json({
      count: rows.length,
      hours,
      servers: rows
    });
  } catch (err) {
    console.error('Error fetching fresh wipes:', err);
    res.status(500).json({ error: 'Failed to fetch servers' });
  }
});

// GET /api/servers - List servers with filters
router.get('/servers', async (req, res) => {
  try {
    const {
      sort = 'players',
      order = 'desc',
      limit = 100,
      minPlayers,
      maxPlayers,
      country,
      search,
      region,
      isModded,
      serverType,
      maxTeamSize,
      minTeamSize,
      lastWipeHours,
      nextWipeHours,
      minWipeDayPlayers,
      minPopulationDensity,
      minHalfLifeDays,
      wipeCycle,
      isPve
    } = req.query;

    let query = 'SELECT * FROM servers WHERE 1=1';
    const params = [];

    if (minPlayers) {
      query += ' AND players >= ?';
      params.push(parseInt(minPlayers));
    }

    if (maxPlayers) {
      query += ' AND max_players <= ?';
      params.push(parseInt(maxPlayers));
    }

    if (country) {
      query += ' AND country = ?';
      params.push(country.toUpperCase());
    }

    if (search) {
      query += ' AND name LIKE ?';
      params.push(`%${search}%`);
    }

    if (region) {
      query += ' AND region = ?';
      params.push(region);
    }

    if (isModded !== undefined) {
      query += ' AND is_modded = ?';
      params.push(isModded === 'true' || isModded === '1' ? 1 : 0);
    }

    if (serverType) {
      query += ' AND server_type = ?';
      params.push(serverType);
    }

    if (maxTeamSize) {
      query += ' AND max_team_size <= ?';
      params.push(parseInt(maxTeamSize));
    }

    if (minTeamSize) {
      query += ' AND max_team_size >= ?';
      params.push(parseInt(minTeamSize));
    }

    if (lastWipeHours) {
      query += ` AND last_wipe > datetime('now', '-${parseInt(lastWipeHours)} hours')`;
    }

    if (nextWipeHours) {
      query += ` AND next_wipe < datetime('now', '+${parseInt(nextWipeHours)} hours')`;
    }

    if (minWipeDayPlayers) {
      query += ' AND wipe_day_players >= ?';
      params.push(parseInt(minWipeDayPlayers));
    }

    if (minPopulationDensity) {
      query += ' AND population_density >= ?';
      params.push(parseFloat(minPopulationDensity));
    }

    if (minHalfLifeDays) {
      query += ' AND half_life_days >= ?';
      params.push(parseFloat(minHalfLifeDays));
    }

    if (wipeCycle) {
      const cycleMap = {
        'daily': 1,
        'weekly': 7,
        'biweekly': 14,
        'monthly': 30
      };
      const cycleDays = cycleMap[wipeCycle.toLowerCase()];
      if (cycleDays) {
        query += ' AND wipe_cycle_days = ?';
        params.push(cycleDays);
      }
    }

    if (isPve !== undefined && isPve !== '') {
      query += ' AND is_pve = ?';
      params.push(isPve === 'true' || isPve === '1' ? 1 : 0);
    }

    const validSorts = ['players', 'last_wipe', 'name', 'max_players', 'max_team_size', 'next_wipe', 'wipe_day_players', 'population_density', 'half_life_days'];
    const sortField = validSorts.includes(sort) ? sort : 'players';
    const sortOrder = order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${sortField} ${sortOrder}`;
    query += ' LIMIT ?';
    params.push(parseInt(limit));

    const rows = db.prepare(query).all(...params);

    res.json({
      count: rows.length,
      servers: rows
    });
  } catch (err) {
    console.error('Error fetching servers:', err);
    res.status(500).json({ error: 'Failed to fetch servers' });
  }
});

// GET /api/server/:id - Get single server details
router.get('/server/:id', async (req, res) => {
  try {
    const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(req.params.id);

    if (!server) {
      return res.status(404).json({ error: 'Server not found' });
    }

    // Get wipe history
    const history = db.prepare(`
      SELECT * FROM wipe_history
      WHERE server_id = ?
      ORDER BY wipe_time DESC
      LIMIT 10
    `).all(req.params.id);

    res.json({
      server,
      wipeHistory: history
    });
  } catch (err) {
    console.error('Error fetching server:', err);
    res.status(500).json({ error: 'Failed to fetch server' });
  }
});

// GET /api/stats - Get overall stats
router.get('/stats', async (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_servers,
        SUM(players) as total_players,
        (SELECT COUNT(*) FROM servers WHERE last_wipe > datetime('now', '-24 hours')) as wiped_24h,
        MAX(updated_at) as last_update
      FROM servers
    `).get();

    res.json(stats);
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// POST /api/ai-search - AI-powered natural language search
router.post('/ai-search', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required' });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({
        error: 'AI search is not configured. Please set ANTHROPIC_API_KEY in environment variables.'
      });
    }

    const aiSearch = new AISearchService(process.env.ANTHROPIC_API_KEY);
    const result = await aiSearch.searchWithAI(query);

    res.json(result);
  } catch (err) {
    console.error('AI search failed:', err);
    res.status(500).json({ error: 'AI search failed. Please try again or use manual filters.' });
  }
});

module.exports = router;
