import axios from 'axios';

const API_BASE_URL = '/api';

export const api = {
  // Get servers with filters
  getServers: async (filters = {}) => {
    const params = new URLSearchParams();

    if (filters.search) params.append('search', filters.search);
    if (filters.country) params.append('country', filters.country);
    if (filters.region) params.append('region', filters.region);
    if (filters.minPlayers) params.append('minPlayers', filters.minPlayers);
    if (filters.maxPlayers) params.append('maxPlayers', filters.maxPlayers);
    if (filters.minTeamSize) params.append('minTeamSize', filters.minTeamSize);
    if (filters.maxTeamSize) params.append('maxTeamSize', filters.maxTeamSize);
    if (filters.isModded !== undefined && filters.isModded !== '') params.append('isModded', filters.isModded);
    if (filters.serverType) params.append('serverType', filters.serverType);
    if (filters.lastWipeHours) params.append('lastWipeHours', filters.lastWipeHours);
    if (filters.nextWipeHours) params.append('nextWipeHours', filters.nextWipeHours);
    if (filters.minWipeDayPlayers) params.append('minWipeDayPlayers', filters.minWipeDayPlayers);
    if (filters.minPopulationDensity) params.append('minPopulationDensity', filters.minPopulationDensity);
    if (filters.minHalfLifeDays) params.append('minHalfLifeDays', filters.minHalfLifeDays);
    if (filters.wipeCycle) params.append('wipeCycle', filters.wipeCycle);
    if (filters.isPve !== undefined && filters.isPve !== '') params.append('isPve', filters.isPve);
    if (filters.sort) params.append('sort', filters.sort);
    if (filters.order) params.append('order', filters.order);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await axios.get(`${API_BASE_URL}/servers?${params}`);
    return response.data;
  },

  // Get single server details
  getServer: async (id) => {
    const response = await axios.get(`${API_BASE_URL}/server/${id}`);
    return response.data;
  },

  // Get recently wiped servers
  getFreshServers: async (hours = 24) => {
    const response = await axios.get(`${API_BASE_URL}/fresh?hours=${hours}`);
    return response.data;
  },

  // Get stats
  getStats: async () => {
    const response = await axios.get(`${API_BASE_URL}/stats`);
    return response.data;
  },

  // AI-powered search
  aiSearch: async (query) => {
    const response = await axios.post(`${API_BASE_URL}/ai-search`, { query });
    return response.data;
  }
};
