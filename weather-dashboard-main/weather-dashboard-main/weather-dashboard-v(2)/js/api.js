// ==========================================
// WEATHERSPHERE - API SERVICE
// ==========================================

const GEO_API =
    "https://geocoding-api.open-meteo.com/v1/search";

const WEATHER_API =
    "https://api.open-meteo.com/v1/forecast";


// Current active request
let controller = null;


// ==========================================
// Generic Fetch Function
// ==========================================

async function fetchJSON(url, options = {}, retries = 2) {

    let lastError;

    for (let attempt = 0; attempt <= retries; attempt++) {

        try {

            const response = await fetch(url, options);

            if (!response.ok) {

                throw new Error(
                    `Request failed with status ${response.status}`
                );
            }

            return await response.json();

        } catch (error) {

            if (error.name === "AbortError") {

                throw error;
            }

            lastError = error;

            if (attempt < retries) {

                const delay =
                    500 * Math.pow(2, attempt);

                await new Promise(resolve =>
                    setTimeout(resolve, delay)
                );
            }
        }
    }

    throw lastError;
}


// ==========================================
// WORLDWIDE LOCATION SEARCH
// ==========================================

export async function searchLocations(query) {

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {

        throw new Error(
            "Please enter a city, area or location."
        );
    }

    const params = new URLSearchParams({

        name: trimmedQuery,

        count: "10",

        language: "en",

        format: "json"
    });

    const url = `${GEO_API}?${params.toString()}`;

    const data = await fetchJSON(url);

    if (!data.results || data.results.length === 0) {

        throw new Error(
            `No location found for "${trimmedQuery}".`
        );
    }

    return data.results;
}


// ==========================================
// WEATHER DATA
// ==========================================

export async function getWeather(latitude, longitude) {

    // Cancel previous request
    if (controller) {

        controller.abort();
    }

    controller = new AbortController();

    const params = new URLSearchParams({

        latitude: latitude,

        longitude: longitude,

        current:
            "temperature_2m," +
            "relative_humidity_2m," +
            "apparent_temperature," +
            "weather_code," +
            "cloud_cover," +
            "pressure_msl," +
            "wind_speed_10m," +
            "wind_direction_10m," +
            "precipitation",

        hourly:
            "temperature_2m," +
            "relative_humidity_2m," +
            "weather_code," +
            "precipitation_probability," +
            "wind_speed_10m," +
            "visibility," +
            "uv_index",

        daily:
            "weather_code," +
            "temperature_2m_max," +
            "temperature_2m_min," +
            "sunrise," +
            "sunset," +
            "precipitation_probability_max",

        timezone: "auto",

        forecast_days: "7"
    });

    const url =
        `${WEATHER_API}?${params.toString()}`;

    try {

        return await fetchJSON(
            url,
            {
                signal: controller.signal
            }
        );

    } finally {

        controller = null;
    }
}


// ==========================================
// Weather Cache Key
// ==========================================

export function createWeatherCacheKey(
    latitude,
    longitude
) {

    return `${Number(latitude).toFixed(3)}_${Number(longitude).toFixed(3)}`;
}