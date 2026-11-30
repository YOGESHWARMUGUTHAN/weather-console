// ==========================================
// WEATHERSPHERE - CENTRAL STATE MANAGEMENT
// ==========================================

export const state = {
    currentLocation: null,
    weather: null,

    favorites: [],
    recentSearches: [],

    unit: "celsius",
    theme: "dark",

    loading: false
};

const listeners = new Set();

export function setState(updates) {
    Object.assign(state, updates);

    listeners.forEach(listener => {
        listener(state);
    });
}

export function subscribe(listener) {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

export function getState() {
    return { ...state };
}