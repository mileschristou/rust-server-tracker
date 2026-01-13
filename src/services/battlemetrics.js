const axios = require('axios');

const BASE_URL = 'https://api.battlemetrics.com';

class BattleMetricsClient {
  constructor(apiKey) {
    this.client = axios.create({
      baseURL: BASE_URL,
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
  }

  async getServers(options = {}) {
    const params = {
      'filter[game]': 'rust',
      'page[size]': options.pageSize || 100,
      'filter[status]': options.status || 'online'
    };

    if (options.search) params['filter[search]'] = options.search;
    if (options.country) params['filter[countries]'] = options.country;
    if (options.minPlayers) params['filter[players][min]'] = options.minPlayers;

    const response = await this.client.get('/servers', { params });
    return response.data;
  }

  async getAllServers(options = {}) {
    const allServers = [];
    let url = '/servers';
    const params = {
      'filter[game]': 'rust',
      'page[size]': 100,
      'filter[status]': 'online'
    };

    if (options.minPlayers) params['filter[players][min]'] = options.minPlayers;

    let pageCount = 0;
    const maxPages = options.maxPages || 50; // Safety limit

    while (url && pageCount < maxPages) {
      const response = await this.client.get(url, { params: pageCount === 0 ? params : {} });
      const servers = response.data.data || [];
      allServers.push(...servers);

      url = response.data.links?.next || null;
      pageCount++;

      // Rate limiting - wait between requests
      if (url) await this.delay(200);
    }

    return allServers;
  }

  async getServer(id) {
    const response = await this.client.get(`/servers/${id}`);
    return response.data.data;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = BattleMetricsClient;
