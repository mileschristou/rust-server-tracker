import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { getPresetOptions, getPresetFilters } from '../config/presets';
import '../styles/ServerList.css';

function ServerList() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    search: '',
    region: '',
    minPlayers: '',
    maxPlayers: '',
    minTeamSize: '',
    maxTeamSize: '',
    isModded: '',
    serverType: '',
    lastWipeHours: '',
    minWipeDayPlayers: '',
    minPopulationDensity: '',
    minHalfLifeDays: '',
    wipeCycle: '',
    isPve: '',
    sort: 'players',
    order: 'desc'
  });
  const [selectedPreset, setSelectedPreset] = useState('none');
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const [aiQuery, setAiQuery] = useState('');
  const [aiExplanation, setAiExplanation] = useState('');

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleAISearch = async (e) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;

    // Show popup that AI search is not set up
    setError('AI search is not currently configured. Please use the manual filters below to find your perfect server!');
    setAiExplanation('');
    return;

    // Commented out for when AI search is enabled:
    // setLoading(true);
    // setError(null);
    // setSearched(true);
    // setAiExplanation('');

    // try {
    //   const data = await api.aiSearch(aiQuery);
    //   setServers(data.servers || []);
    //   setAiExplanation(data.explanation || '');
    // } catch (err) {
    //   if (err.response?.status === 503) {
    //     setError('AI search is not configured. Please use manual filters below or contact the administrator.');
    //   } else {
    //     setError('AI search failed. Please try manual filters below.');
    //   }
    //   console.error('Error with AI search:', err);
    // } finally {
    //   setLoading(false);
    // }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSearched(true);
    setAiExplanation('');

    try {
      const data = await api.getServers(filters);
      setServers(data.servers || []);
    } catch (err) {
      setError('Failed to fetch servers. Please try again.');
      console.error('Error fetching servers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetChange = async (e) => {
    const presetKey = e.target.value;
    setSelectedPreset(presetKey);

    if (presetKey === 'none') {
      // Clear all filters
      setFilters({
        search: '',
        region: '',
        minPlayers: '',
        maxPlayers: '',
        minTeamSize: '',
        maxTeamSize: '',
        isModded: '',
        serverType: '',
        lastWipeHours: '',
        minWipeDayPlayers: '',
        minPopulationDensity: '',
        minHalfLifeDays: '',
        wipeCycle: '',
        isPve: '',
        sort: 'players',
        order: 'desc'
      });
      setServers([]);
      setSearched(false);
      setError(null);
    } else {
      // Apply preset filters
      const presetFilters = getPresetFilters(presetKey);
      const newFilters = { ...filters, ...presetFilters };
      setFilters(newFilters);

      // Automatically trigger search
      setLoading(true);
      setError(null);
      setSearched(true);
      setAiExplanation('');

      try {
        const data = await api.getServers(newFilters);
        setServers(data.servers || []);
      } catch (err) {
        setError('Failed to fetch servers. Please try again.');
        console.error('Error fetching servers:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  const getOrderLabels = () => {
    switch (filters.sort) {
      case 'players':
        return { desc: 'Most Players First', asc: 'Least Players First' };
      case 'wipe_day_players':
        return { desc: 'Highest Wipe Pop', asc: 'Lowest Wipe Pop' };
      case 'population_density':
        return { desc: 'Highest Density', asc: 'Lowest Density' };
      case 'half_life_days':
        return { desc: 'Longest Retention', asc: 'Shortest Retention' };
      case 'last_wipe':
        return { desc: 'Most Recently Wiped', asc: 'Oldest Wipe First' };
      case 'name':
        return { desc: 'Z to A', asc: 'A to Z' };
      case 'max_players':
        return { desc: 'Highest Capacity', asc: 'Lowest Capacity' };
      case 'max_team_size':
        return { desc: 'Largest Teams', asc: 'Smallest Teams' };
      default:
        return { desc: 'High to Low', asc: 'Low to High' };
    }
  };

  const formatLastWipe = (wipeTime) => {
    if (!wipeTime) return 'Unknown';
    const date = new Date(wipeTime);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays}d ${diffHours % 24}h ago`;
    } else if (diffHours > 0) {
      return `${diffHours}h ago`;
    } else {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return `${diffMins}m ago`;
    }
  };

  const formatWipeCycle = (cycleDays) => {
    if (!cycleDays) return null;
    const cycleMap = {
      1: 'Daily',
      7: 'Weekly',
      14: 'Biweekly',
      30: 'Monthly'
    };
    return cycleMap[cycleDays] || `${cycleDays}d`;
  };

  return (
    <div className="server-list-container">
      <div className="ai-search-section">
        <h2>🤖 AI-Powered Search</h2>
        <p className="ai-search-hint">
          Describe what you're looking for in plain English. Examples:
          <br />
          "I want a vanilla European server with low population that wiped today"
          <br />
          "Show me high pop modded servers in North America"
        </p>
        <form onSubmit={handleAISearch} className="ai-search-form">
          <input
            type="text"
            className="ai-search-input"
            placeholder="Describe the server you're looking for..."
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="ai-search-button" disabled={loading || !aiQuery.trim()}>
            {loading ? 'Searching...' : 'Search with AI'}
          </button>
        </form>
        {aiExplanation && (
          <div className="ai-explanation">
            <strong>AI understood:</strong> {aiExplanation}
          </div>
        )}
      </div>

      <div className="preset-section">
        <h2>⚡ Quick Presets</h2>
        <p className="preset-hint">Choose a preset to instantly apply pre-configured filters</p>
        <select
          className="preset-selector"
          value={selectedPreset}
          onChange={handlePresetChange}
          disabled={loading}
        >
          {getPresetOptions().map(preset => (
            <option key={preset.value} value={preset.value}>
              {preset.label}
            </option>
          ))}
        </select>
        {selectedPreset !== 'none' && (
          <p className="preset-description">
            {getPresetOptions().find(p => p.value === selectedPreset)?.description}
          </p>
        )}
      </div>

      <div className="divider">
        <span>OR use manual filters</span>
      </div>

      <div className="filters-section">
        <h2>Manual Filters</h2>
        <form onSubmit={handleSearch} className="filters-form">
          <div className="filter-row">
            <div className="filter-group">
              <label>Search Name</label>
              <input
                type="text"
                name="search"
                placeholder="Server name..."
                value={filters.search}
                onChange={handleFilterChange}
              />
            </div>

            <div className="filter-group">
              <label>Region</label>
              <select name="region" value={filters.region} onChange={handleFilterChange}>
                <option value="">All Regions</option>
                <option value="North America">North America</option>
                <option value="Europe">Europe</option>
                <option value="Asia">Asia</option>
                <option value="Oceania">Oceania</option>
                <option value="South America">South America</option>
                <option value="Russia">Russia</option>
                <option value="Middle East">Middle East</option>
                <option value="Africa">Africa</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="filter-row">
            <div className="filter-group">
              <label>Min Players</label>
              <input
                type="number"
                name="minPlayers"
                placeholder="0"
                value={filters.minPlayers}
                onChange={handleFilterChange}
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Max Capacity</label>
              <input
                type="number"
                name="maxPlayers"
                placeholder="500"
                value={filters.maxPlayers}
                onChange={handleFilterChange}
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Min Group Size</label>
              <input
                type="number"
                name="minTeamSize"
                placeholder="1"
                value={filters.minTeamSize}
                onChange={handleFilterChange}
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Max Group Size</label>
              <input
                type="number"
                name="maxTeamSize"
                placeholder="Unlimited"
                value={filters.maxTeamSize}
                onChange={handleFilterChange}
                min="0"
              />
            </div>
          </div>

          <div className="filter-row">
            <div className="filter-group">
              <label>Server Type</label>
              <select name="isModded" value={filters.isModded} onChange={handleFilterChange}>
                <option value="">All Types</option>
                <option value="0">Vanilla Only</option>
                <option value="1">Modded Only</option>
              </select>
            </div>

            <div className="filter-group">
              <label>PVP/PVE</label>
              <select name="isPve" value={filters.isPve} onChange={handleFilterChange}>
                <option value="">All Servers</option>
                <option value="0">PVP Only</option>
                <option value="1">PVE Only</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Wiped Within (Hours)</label>
              <input
                type="number"
                name="lastWipeHours"
                placeholder="24"
                value={filters.lastWipeHours}
                onChange={handleFilterChange}
                min="0"
              />
            </div>
          </div>

          <div className="filter-row">
            <div className="filter-group">
              <label>Min Wipe Day Players</label>
              <input
                type="number"
                name="minWipeDayPlayers"
                placeholder="100"
                value={filters.minWipeDayPlayers}
                onChange={handleFilterChange}
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Min Population Density</label>
              <input
                type="number"
                name="minPopulationDensity"
                placeholder="1.5"
                step="0.1"
                value={filters.minPopulationDensity}
                onChange={handleFilterChange}
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Min Half-Life (Days)</label>
              <input
                type="number"
                name="minHalfLifeDays"
                placeholder="1"
                step="0.1"
                value={filters.minHalfLifeDays}
                onChange={handleFilterChange}
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Wipe Cycle</label>
              <select name="wipeCycle" value={filters.wipeCycle} onChange={handleFilterChange}>
                <option value="">Any</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="filter-row">
            <div className="filter-group">
              <label>Sort By</label>
              <select name="sort" value={filters.sort} onChange={handleFilterChange}>
                <option value="players">Current Players</option>
                <option value="wipe_day_players">Wipe Day Players</option>
                <option value="population_density">Population Density</option>
                <option value="half_life_days">Half-Life</option>
                <option value="last_wipe">Last Wipe Time</option>
                <option value="name">Server Name</option>
                <option value="max_players">Max Capacity</option>
                <option value="max_team_size">Max Team Size</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Sort Order</label>
              <select name="order" value={filters.order} onChange={handleFilterChange}>
                <option value="desc">{getOrderLabels().desc}</option>
                <option value="asc">{getOrderLabels().asc}</option>
              </select>
            </div>
          </div>

          <button type="submit" className="search-button" disabled={loading}>
            {loading ? 'Searching...' : 'Search Servers'}
          </button>
        </form>
      </div>

      {error && <div className="error-message">{error}</div>}

      {searched && !loading && (
        <div className="results-section">
          <h3>
            {servers.length > 0
              ? `Found ${servers.length} server${servers.length !== 1 ? 's' : ''}`
              : 'No servers found matching your criteria'}
          </h3>

          <div className="servers-grid">
            {servers.map(server => (
              <div
                key={server.id}
                className="server-card"
                onClick={() => navigate(`/server/${server.id}`)}
              >
                <div className="server-header">
                  <h4>{server.name}</h4>
                  <span className="country-badge">{server.country || 'N/A'}</span>
                </div>

                <div className="server-info">
                  <div className="info-item">
                    <span className="label">Players:</span>
                    <span className="value">{server.players}/{server.max_players}</span>
                  </div>

                  <div className="info-item">
                    <span className="label">Last Wipe:</span>
                    <span className="value wipe-time">{formatLastWipe(server.last_wipe)}</span>
                  </div>

                  {server.max_team_size && (
                    <div className="info-item">
                      <span className="label">Max Group:</span>
                      <span className="value">{server.max_team_size}</span>
                    </div>
                  )}

                  {server.is_modded !== null && (
                    <div className="info-item">
                      <span className="label">Type:</span>
                      <span className="value">{server.is_modded ? 'Modded' : 'Vanilla'}</span>
                    </div>
                  )}

                  {server.region && (
                    <div className="info-item">
                      <span className="label">Region:</span>
                      <span className="value">{server.region}</span>
                    </div>
                  )}

                  {server.wipe_day_players && (
                    <div className="info-item">
                      <span className="label">Wipe Players:</span>
                      <span className="value">{server.wipe_day_players}</span>
                    </div>
                  )}

                  {server.population_density && (
                    <div className="info-item">
                      <span className="label">Pop Density:</span>
                      <span className="value">{server.population_density}/km²</span>
                    </div>
                  )}

                  {server.half_life_days && (
                    <div className="info-item">
                      <span className="label">Half-Life:</span>
                      <span className="value">{server.half_life_days}d</span>
                    </div>
                  )}

                  {formatWipeCycle(server.wipe_cycle_days) && (
                    <div className="info-item">
                      <span className="label">Wipe Cycle:</span>
                      <span className="value">{formatWipeCycle(server.wipe_cycle_days)}</span>
                    </div>
                  )}

                  {server.is_pve !== null && server.is_pve !== undefined && (
                    <div className="info-item">
                      <span className="label">Mode:</span>
                      <span className="value">{server.is_pve ? 'PVE' : 'PVP'}</span>
                    </div>
                  )}
                </div>

                <div className="server-footer">
                  <span className="click-hint">Click for details →</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ServerList;
