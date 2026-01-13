const db = require('../db/pool');
const BattleMetricsClient = require('./battlemetrics');

class ServerScraper {
  constructor(apiKey) {
    this.bm = new BattleMetricsClient(apiKey);
  }

  async scrapeAndUpdate() {
    console.log(`[${new Date().toISOString()}] Starting server scrape...`);

    try {
      const servers = await this.bm.getAllServers({ minPlayers: 1 });
      console.log(`Fetched ${servers.length} servers from BattleMetrics`);

      let updated = 0;
      let wipesDetected = 0;

      for (const server of servers) {
        const result = this.upsertServer(server);
        if (result.updated) updated++;
        if (result.wipeDetected) wipesDetected++;
      }

      console.log(`Updated ${updated} servers, detected ${wipesDetected} wipes`);
      return { updated, wipesDetected, total: servers.length };
    } catch (err) {
      console.error('Scrape failed:', err.message);
      throw err;
    }
  }

  upsertServer(serverData) {
    let wipeDetected = false;
    const attrs = serverData.attributes;
    const details = attrs.details || {};

    // Check for existing server to detect wipes
    const existing = db.prepare('SELECT map_seed, last_wipe FROM servers WHERE id = ?').get(serverData.id);

    const lastWipe = details.rust_last_wipe || null;
    const mapSeed = details.rust_world_seed || null;
    const mapSize = details.rust_world_size || null;

    // Extract additional filter fields
    const maxTeamSize = details.rust_max_team_size || details.rust_max_group_size || null;
    const isModded = details.rust_modded || details.rust_type === 'modded' ? 1 : 0;
    const serverType = details.rust_type || (isModded ? 'modded' : 'vanilla');
    const nextWipe = details.rust_next_wipe || null;
    const wipeSchedule = details.rust_wipe_schedule || null;

    // Map country to region
    const region = this.getRegion(attrs.country);

    // Calculate server statistics
    const wipeDayPlayers = this.estimateWipeDayPlayers(attrs.players, attrs.maxPlayers, lastWipe);
    const populationDensity = this.calculatePopulationDensity(attrs.players, mapSize);
    const halfLifeDays = this.calculateHalfLife(serverData.id, attrs.players, wipeDayPlayers);
    const wipeCycleDays = this.estimateWipeCycle(wipeSchedule, serverData.id);
    const isPve = this.detectPve(attrs.name, details);

    // Detect wipe by seed change or explicit wipe time change
    if (existing) {
      const oldSeed = existing.map_seed;
      const newSeed = mapSeed;

      if (oldSeed && newSeed && oldSeed !== newSeed) {
        wipeDetected = true;
        this.recordWipe(serverData.id, oldSeed, newSeed, lastWipe);
      } else if (lastWipe && existing.last_wipe) {
        const oldWipeTime = new Date(existing.last_wipe).getTime();
        const newWipeTime = new Date(lastWipe).getTime();
        if (newWipeTime > oldWipeTime) {
          wipeDetected = true;
          this.recordWipe(serverData.id, oldSeed, newSeed, lastWipe);
        }
      }
    }

    // Upsert server
    const upsert = db.prepare(`
      INSERT INTO servers (id, name, ip, port, players, max_players, map, map_seed, map_size, country, last_wipe, rank, details, max_team_size, is_modded, server_type, region, next_wipe, wipe_schedule, wipe_day_players, population_density, half_life_days, wipe_cycle_days, is_pve, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        players = excluded.players,
        max_players = excluded.max_players,
        map = excluded.map,
        map_seed = excluded.map_seed,
        map_size = excluded.map_size,
        last_wipe = excluded.last_wipe,
        rank = excluded.rank,
        details = excluded.details,
        max_team_size = excluded.max_team_size,
        is_modded = excluded.is_modded,
        server_type = excluded.server_type,
        region = excluded.region,
        next_wipe = excluded.next_wipe,
        wipe_schedule = excluded.wipe_schedule,
        wipe_day_players = excluded.wipe_day_players,
        population_density = excluded.population_density,
        half_life_days = excluded.half_life_days,
        wipe_cycle_days = excluded.wipe_cycle_days,
        is_pve = excluded.is_pve,
        updated_at = datetime('now')
    `);

    upsert.run(
      serverData.id,
      attrs.name,
      attrs.ip,
      attrs.port,
      attrs.players || 0,
      attrs.maxPlayers || 0,
      attrs.map,
      mapSeed,
      mapSize,
      attrs.country,
      lastWipe,
      attrs.rank,
      JSON.stringify(details),
      maxTeamSize,
      isModded,
      serverType,
      region,
      nextWipe,
      wipeSchedule,
      wipeDayPlayers,
      populationDensity,
      halfLifeDays,
      wipeCycleDays,
      isPve
    );

    return { updated: true, wipeDetected };
  }

  recordWipe(serverId, oldSeed, newSeed, wipeTime) {
    db.prepare(`
      INSERT INTO wipe_history (server_id, wipe_time, previous_seed, new_seed)
      VALUES (?, ?, ?, ?)
    `).run(serverId, wipeTime || new Date().toISOString(), oldSeed, newSeed);
  }

  estimateWipeDayPlayers(currentPlayers, maxPlayers, lastWipe) {
    // If server wiped within last 24 hours, use current players
    if (lastWipe) {
      const hoursSinceWipe = (Date.now() - new Date(lastWipe).getTime()) / (1000 * 60 * 60);
      if (hoursSinceWipe < 24) {
        return Math.max(currentPlayers, Math.floor(maxPlayers * 0.7)); // Assume 70% capacity on wipe day
      }
    }
    // Otherwise estimate based on max players
    return maxPlayers ? Math.floor(maxPlayers * 0.6) : currentPlayers;
  }

  calculatePopulationDensity(currentPlayers, mapSize) {
    if (!mapSize || mapSize === 0) return null;
    // Map size is in meters, convert to km²: (mapSize/1000)²
    const mapSizeKm2 = Math.pow(mapSize / 1000, 2);
    return mapSizeKm2 > 0 ? parseFloat((currentPlayers / mapSizeKm2).toFixed(2)) : null;
  }

  calculateHalfLife(serverId, currentPlayers, wipeDayPlayers) {
    // Placeholder: needs historical tracking
    // For now, estimate based on current vs wipe day players
    if (!wipeDayPlayers || wipeDayPlayers === 0) return null;

    const playerRatio = currentPlayers / wipeDayPlayers;
    if (playerRatio >= 0.5) return 1; // Still above half
    if (playerRatio >= 0.25) return 0.5; // Quick decay
    return 0.25; // Very fast decay
  }

  estimateWipeCycle(wipeSchedule, serverId) {
    if (!wipeSchedule) return null;

    // Parse common wipe schedule strings
    const schedule = wipeSchedule.toLowerCase();
    if (schedule.includes('daily') || schedule.includes('24') || schedule.includes('1 day')) return 1;
    if (schedule.includes('weekly') || schedule.includes('7') || schedule.includes('week')) return 7;
    if (schedule.includes('biweekly') || schedule.includes('14') || schedule.includes('2 week')) return 14;
    if (schedule.includes('monthly') || schedule.includes('30') || schedule.includes('month')) return 30;

    return null;
  }

  detectPve(serverName, details) {
    const name = (serverName || '').toLowerCase();
    const detailsStr = JSON.stringify(details).toLowerCase();

    // Check for PVE indicators
    if (name.includes('pve') || name.includes('no pvp') || name.includes('non-pvp')) return 1;
    if (detailsStr.includes('pve') || detailsStr.includes('"pvp":false')) return 1;

    return 0; // Default to PVP
  }

  getRegion(countryCode) {
    if (!countryCode) return null;

    const regions = {
      // North America
      'US': 'North America',
      'CA': 'North America',
      'MX': 'North America',

      // Europe
      'GB': 'Europe',
      'DE': 'Europe',
      'FR': 'Europe',
      'IT': 'Europe',
      'ES': 'Europe',
      'NL': 'Europe',
      'BE': 'Europe',
      'SE': 'Europe',
      'NO': 'Europe',
      'DK': 'Europe',
      'FI': 'Europe',
      'PL': 'Europe',
      'CZ': 'Europe',
      'AT': 'Europe',
      'CH': 'Europe',
      'IE': 'Europe',
      'PT': 'Europe',
      'RO': 'Europe',
      'GR': 'Europe',
      'HU': 'Europe',
      'BG': 'Europe',
      'SK': 'Europe',
      'HR': 'Europe',
      'LT': 'Europe',
      'LV': 'Europe',
      'EE': 'Europe',
      'SI': 'Europe',

      // Asia
      'CN': 'Asia',
      'JP': 'Asia',
      'KR': 'Asia',
      'SG': 'Asia',
      'HK': 'Asia',
      'TW': 'Asia',
      'TH': 'Asia',
      'MY': 'Asia',
      'ID': 'Asia',
      'PH': 'Asia',
      'VN': 'Asia',
      'IN': 'Asia',

      // Oceania
      'AU': 'Oceania',
      'NZ': 'Oceania',

      // South America
      'BR': 'South America',
      'AR': 'South America',
      'CL': 'South America',
      'CO': 'South America',
      'PE': 'South America',
      'VE': 'South America',

      // Russia & Eastern Europe
      'RU': 'Russia',
      'UA': 'Russia',
      'BY': 'Russia',

      // Middle East
      'TR': 'Middle East',
      'AE': 'Middle East',
      'SA': 'Middle East',
      'IL': 'Middle East',

      // Africa
      'ZA': 'Africa',
      'EG': 'Africa',
      'NG': 'Africa',
      'KE': 'Africa'
    };

    return regions[countryCode.toUpperCase()] || 'Other';
  }
}

module.exports = ServerScraper;
