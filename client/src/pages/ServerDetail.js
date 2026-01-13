import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import '../styles/ServerDetail.css';

function ServerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchServerDetails = async () => {
      try {
        const serverData = await api.getServer(id);
        setData(serverData);
      } catch (err) {
        setError('Failed to load server details');
        console.error('Error fetching server details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchServerDetails();
  }, [id]);

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTimeSince = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    }
  };

  if (loading) {
    return (
      <div className="server-detail-container">
        <div className="loading">Loading server details...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="server-detail-container">
        <div className="error-message">{error || 'Server not found'}</div>
        <button onClick={() => navigate('/')} className="back-button">
          Back to Search
        </button>
      </div>
    );
  }

  const { server, wipeHistory } = data;

  return (
    <div className="server-detail-container">
      <button onClick={() => navigate('/')} className="back-button">
        ← Back to Search
      </button>

      <div className="server-detail-card">
        <div className="server-detail-header">
          <h2>{server.name}</h2>
          <span className="country-badge-large">{server.country || 'N/A'}</span>
        </div>

        <div className="server-stats">
          <div className="stat-card">
            <span className="stat-label">Current Players</span>
            <span className="stat-value">{server.players}/{server.max_players}</span>
            <span className="stat-subtext">
              {server.max_players > 0
                ? `${Math.round((server.players / server.max_players) * 100)}% full`
                : 'N/A'}
            </span>
          </div>

          <div className="stat-card">
            <span className="stat-label">Last Wipe</span>
            <span className="stat-value">{formatTimeSince(server.last_wipe)}</span>
            <span className="stat-subtext">{formatDate(server.last_wipe)}</span>
          </div>

          {server.rank && (
            <div className="stat-card">
              <span className="stat-label">Server Rank</span>
              <span className="stat-value">#{server.rank}</span>
              <span className="stat-subtext">Global ranking</span>
            </div>
          )}

          {server.max_team_size && (
            <div className="stat-card">
              <span className="stat-label">Max Group Size</span>
              <span className="stat-value">{server.max_team_size}</span>
              <span className="stat-subtext">Team limit</span>
            </div>
          )}
        </div>

        <div className="server-details">
          <h3>Server Information</h3>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Server ID:</span>
              <span className="detail-value">{server.id}</span>
            </div>

            <div className="detail-item">
              <span className="detail-label">IP Address:</span>
              <span className="detail-value">{server.ip || 'N/A'}</span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Port:</span>
              <span className="detail-value">{server.port || 'N/A'}</span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Last Updated:</span>
              <span className="detail-value">{formatDate(server.updated_at)}</span>
            </div>

            {server.region && (
              <div className="detail-item">
                <span className="detail-label">Region:</span>
                <span className="detail-value">{server.region}</span>
              </div>
            )}

            {server.is_modded !== null && (
              <div className="detail-item">
                <span className="detail-label">Server Type:</span>
                <span className="detail-value">{server.is_modded ? 'Modded' : 'Vanilla'}</span>
              </div>
            )}

            {server.next_wipe && (
              <div className="detail-item">
                <span className="detail-label">Next Wipe:</span>
                <span className="detail-value">{formatDate(server.next_wipe)}</span>
              </div>
            )}

            {server.map_size && (
              <div className="detail-item">
                <span className="detail-label">Map Size:</span>
                <span className="detail-value">{server.map_size}m</span>
              </div>
            )}
          </div>
        </div>

        {wipeHistory && wipeHistory.length > 0 && (
          <div className="wipe-history">
            <h3>Wipe History</h3>
            <div className="history-list">
              {wipeHistory.map((wipe, index) => (
                <div key={index} className="history-item">
                  <div className="history-icon">🔄</div>
                  <div className="history-info">
                    <span className="history-date">{formatDate(wipe.wipe_time)}</span>
                    <span className="history-ago">{formatTimeSince(wipe.wipe_time)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(() => {
          try {
            const details = typeof server.details === 'string' ? JSON.parse(server.details) : server.details;
            const description = details?.rust_description || details?.description;

            if (description && description.length > 0 && description.length < 1000) {
              return (
                <div className="server-description">
                  <h3>Description</h3>
                  <p>{description}</p>
                </div>
              );
            }
          } catch (e) {
            // If parsing fails or no valid description, don't show anything
          }
          return null;
        })()}
      </div>
    </div>
  );
}

export default ServerDetail;
