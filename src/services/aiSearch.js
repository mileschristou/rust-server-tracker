const Anthropic = require('@anthropic-ai/sdk');
const db = require('../db/pool');

class AISearchService {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error('Anthropic API key is required for AI search');
    }
    this.client = new Anthropic({ apiKey });
  }

  async parseQuery(userQuery) {
    const prompt = `You are a helpful assistant that converts natural language queries into structured search filters for a Rust server database.

Available filters:
- region: "North America", "Europe", "Asia", "Oceania", "South America", "Russia", "Middle East", "Africa", "Other"
- minPlayers: number (minimum current players)
- maxPlayers: number (maximum server capacity)
- minTeamSize: number (minimum group size limit)
- maxTeamSize: number (maximum group size limit)
- isModded: boolean (true for modded, false for vanilla)
- lastWipeHours: number (servers that wiped within X hours ago)
- nextWipeHours: number (servers wiping within X hours from now)
- sort: "players", "last_wipe", "next_wipe", "name", "max_players", "max_team_size"
- order: "asc" or "desc"
- search: string (search server names)

User query: "${userQuery}"

Extract the search filters from this query and respond with ONLY a valid JSON object. No other text.
Example format:
{
  "filters": {
    "region": "Europe",
    "minPlayers": 10,
    "isModded": false,
    "lastWipeHours": 24
  },
  "explanation": "Looking for vanilla European servers with at least 10 players that wiped in the last 24 hours"
}`;

    try {
      const message = await this.client.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: prompt
        }]
      });

      const responseText = message.content[0].text;
      const parsed = JSON.parse(responseText);

      return {
        filters: parsed.filters || {},
        explanation: parsed.explanation || 'Search filters applied'
      };
    } catch (err) {
      console.error('AI search parsing failed:', err);
      throw new Error('Failed to parse search query');
    }
  }

  async searchWithAI(userQuery, limit = 20) {
    // Parse the natural language query into filters
    const { filters, explanation } = await this.parseQuery(userQuery);

    // Build SQL query
    let query = 'SELECT * FROM servers WHERE 1=1';
    const params = [];

    if (filters.minPlayers) {
      query += ' AND players >= ?';
      params.push(parseInt(filters.minPlayers));
    }

    if (filters.maxPlayers) {
      query += ' AND max_players <= ?';
      params.push(parseInt(filters.maxPlayers));
    }

    if (filters.search) {
      query += ' AND name LIKE ?';
      params.push(`%${filters.search}%`);
    }

    if (filters.region) {
      query += ' AND region = ?';
      params.push(filters.region);
    }

    if (filters.isModded !== undefined) {
      query += ' AND is_modded = ?';
      params.push(filters.isModded ? 1 : 0);
    }

    if (filters.maxTeamSize) {
      query += ' AND max_team_size <= ?';
      params.push(parseInt(filters.maxTeamSize));
    }

    if (filters.minTeamSize) {
      query += ' AND max_team_size >= ?';
      params.push(parseInt(filters.minTeamSize));
    }

    if (filters.lastWipeHours) {
      query += ` AND last_wipe > datetime('now', '-${parseInt(filters.lastWipeHours)} hours')`;
    }

    if (filters.nextWipeHours) {
      query += ` AND next_wipe < datetime('now', '+${parseInt(filters.nextWipeHours)} hours')`;
    }

    // Default sort by players if not specified
    const sortField = filters.sort || 'players';
    const sortOrder = filters.order || 'desc';
    query += ` ORDER BY ${sortField} ${sortOrder.toUpperCase()}`;
    query += ' LIMIT ?';
    params.push(limit);

    const servers = db.prepare(query).all(...params);

    return {
      servers,
      filters,
      explanation,
      count: servers.length
    };
  }
}

module.exports = AISearchService;
