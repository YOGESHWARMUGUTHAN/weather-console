// ==========================================
// WEATHERSPHERE - LOCAL STORAGE
// ==========================================

const KEYS = {
    settings: "weathersphere-settings",
    favorites: "weathersphere-favorites",
    recent: "weathersphere-recent",
    cache: "weathersphere-weather-cache",
    lastLocation: "weathersphere-last-location"
};


// ------------------------------------------
// Generic JSON Functions
// ------------------------------------------

export function loadJSON(key, fallback = null) {
    try {
        const value = localStorage.getItem(key);

        if (!value) {
            return fallback;
        }

        return JSON.parse(value);

    } catch (error) {
        console.error("Storage read error:", error);
        return fallback;
    }
}


export function saveJSON(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));

        return true;

    } catch (error) {
        console.error("Storage save error:", error);

        return false;
    }
}


// ------------------------------------------
// Settings
// ------------------------------------------

export function loadSettings() {

    return loadJSON(KEYS.settings, {
        unit: "celsius",
        theme: "dark"
    });
}


export function saveSettings(settings) {

    saveJSON(KEYS.settings, settings);
}


// ------------------------------------------
// Favorites
// ------------------------------------------

export function loadFavorites() {

    return loadJSON(KEYS.favorites, []);
}


export function saveFavorites(favorites) {

    saveJSON(KEYS.favorites, favorites);
}


// ------------------------------------------
// Recent Searches
// ------------------------------------------

export function loadRecentSearches() {

    return loadJSON(KEYS.recent, []);
}


export function saveRecentSearches(searches) {

    saveJSON(KEYS.recent, searches);
}


// ------------------------------------------
// Last Location
// ------------------------------------------

export function loadLastLocation() {

    return loadJSON(KEYS.lastLocation, null);
}


export function saveLastLocation(location) {

    saveJSON(KEYS.lastLocation, location);
}


// ------------------------------------------
// Weather Cache
// ------------------------------------------

export function cacheWeather(key, data, ttl = 10 * 60 * 1000) {

    const cacheObject = {
        timestamp: Date.now(),
        expires: Date.now() + ttl,
        data: data
    };

    saveJSON(`${KEYS.cache}-${key}`, cacheObject);
}


export function getCachedWeather(key) {

    const cached = loadJSON(`${KEYS.cache}-${key}`, null);

    if (!cached) {
        return null;
    }

    if (Date.now() > cached.expires) {

        localStorage.removeItem(`${KEYS.cache}-${key}`);

        return null;
    }

    return cached.data;
}