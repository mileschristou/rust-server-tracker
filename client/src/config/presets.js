// Server filter presets configuration
// Easy to extend with new presets

export const FILTER_PRESETS = {
  none: {
    label: "None (Clear All Filters)",
    filters: {}
  },

  eu_quad_x1_weekly: {
    label: "EU Quad x1 Weekly",
    description: "European servers, max group size 4, vanilla 1x rates, weekly wipe, high wipe day pop",
    filters: {
      region: "Europe",
      maxTeamSize: 4,
      isModded: "0", // Vanilla only
      wipeCycle: "weekly",
      minWipeDayPlayers: 100,
      lastWipeHours: 24, // Fresh wipe
      isPve: "0", // PVP only
      sort: "wipe_day_players",
      order: "desc"
    }
  },

  // More presets can be added here following the same pattern
  // Examples for future:

  /*
  eu_quad_x2_weekly: {
    label: "EU Quad x2 Weekly",
    description: "European servers, max group size 4, 2x rates, weekly wipe",
    filters: {
      region: "Europe",
      maxTeamSize: 4,
      isModded: "1",
      wipeCycle: "weekly",
      minWipeDayPlayers: 100,
      lastWipeHours: 24,
      isPve: "0",
      sort: "wipe_day_players",
      order: "desc"
    }
  },

  eu_trio_x1_weekly: {
    label: "EU Trio x1 Weekly",
    description: "European servers, max group size 3, vanilla, weekly wipe",
    filters: {
      region: "Europe",
      maxTeamSize: 3,
      isModded: "0",
      wipeCycle: "weekly",
      minWipeDayPlayers: 100,
      lastWipeHours: 24,
      isPve: "0",
      sort: "wipe_day_players",
      order: "desc"
    }
  },

  na_duo_x1_biweekly: {
    label: "NA Duo x1 Biweekly",
    description: "North American servers, max group size 2, vanilla, biweekly wipe",
    filters: {
      region: "North America",
      maxTeamSize: 2,
      isModded: "0",
      wipeCycle: "biweekly",
      minWipeDayPlayers: 80,
      lastWipeHours: 48,
      isPve: "0",
      sort: "wipe_day_players",
      order: "desc"
    }
  },

  high_pop_fresh_wipe: {
    label: "High Pop Fresh Wipe",
    description: "Any region, fresh wipe servers with 200+ wipe day players",
    filters: {
      minWipeDayPlayers: 200,
      lastWipeHours: 24,
      isPve: "0",
      sort: "wipe_day_players",
      order: "desc"
    }
  }
  */
};

// Get array of preset options for dropdown
export const getPresetOptions = () => {
  return Object.entries(FILTER_PRESETS).map(([key, preset]) => ({
    value: key,
    label: preset.label,
    description: preset.description
  }));
};

// Get filters for a specific preset
export const getPresetFilters = (presetKey) => {
  return FILTER_PRESETS[presetKey]?.filters || {};
};
