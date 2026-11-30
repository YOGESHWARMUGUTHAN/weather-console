/* =========================================================
   WEATHERSPHERE
   ADVANCED WORLDWIDE WEATHER DASHBOARD
   ========================================================= */

/* =========================================================
   API CONFIGURATION
   ========================================================= */

const GEO_API =
    "https://geocoding-api.open-meteo.com/v1/search";

const WEATHER_API =
    "https://api.open-meteo.com/v1/forecast";


/* =========================================================
   APPLICATION STATE
   ========================================================= */

const state = {

    location: null,

    weather: null,

    unit: localStorage.getItem("weatherUnit") || "celsius",

    theme: localStorage.getItem("weatherTheme") || "dark",

    favorites:
        JSON.parse(
            localStorage.getItem("weatherFavorites") || "[]"
        ),

    controller: null
};


/* =========================================================
   DOM ELEMENTS
   ========================================================= */

const elements = {

    searchForm:
        document.getElementById("searchForm"),

    searchInput:
        document.getElementById("searchInput"),

    searchResults:
        document.getElementById("searchResults"),

    locationBtn:
        document.getElementById("locationBtn"),

    unitToggle:
        document.getElementById("unitToggle"),

    themeToggle:
        document.getElementById("themeToggle"),

    status:
        document.getElementById("status"),

    loading:
        document.getElementById("loading"),

    dashboard:
        document.getElementById("weatherDashboard"),

    locationName:
        document.getElementById("locationName"),

    locationDetails:
        document.getElementById("locationDetails"),

    localTime:
        document.getElementById("localTime"),

    timezone:
        document.getElementById("timezone"),

    weatherIcon:
        document.getElementById("weatherIcon"),

    temperature:
        document.getElementById("temperature"),

    weatherDescription:
        document.getElementById("weatherDescription"),

    feelsLike:
        document.getElementById("feelsLike"),

    sunrise:
        document.getElementById("sunrise"),

    sunset:
        document.getElementById("sunset"),

    humidity:
        document.getElementById("humidity"),

    wind:
        document.getElementById("wind"),

    windDirection:
        document.getElementById("windDirection"),

    cloud:
        document.getElementById("cloud"),

    rain:
        document.getElementById("rain"),

    visibility:
        document.getElementById("visibility"),

    uv:
        document.getElementById("uv"),

    pressure:
        document.getElementById("pressure"),

    hourlyForecast:
        document.getElementById("hourlyForecast"),

    dailyForecast:
        document.getElementById("dailyForecast"),

    favorites:
        document.getElementById("favorites"),

    lastUpdated:
        document.getElementById("lastUpdated")
};


/* =========================================================
   WEATHER CODE DATABASE
   ========================================================= */

const weatherCodes = {

    0: {
        description: "Clear Sky",
        icon: "☀️"
    },

    1: {
        description: "Mainly Clear",
        icon: "🌤️"
    },

    2: {
        description: "Partly Cloudy",
        icon: "⛅"
    },

    3: {
        description: "Overcast",
        icon: "☁️"
    },

    45: {
        description: "Fog",
        icon: "🌫️"
    },

    48: {
        description: "Rime Fog",
        icon: "🌫️"
    },

    51: {
        description: "Light Drizzle",
        icon: "🌦️"
    },

    53: {
        description: "Moderate Drizzle",
        icon: "🌦️"
    },

    55: {
        description: "Heavy Drizzle",
        icon: "🌧️"
    },

    56: {
        description: "Freezing Drizzle",
        icon: "🌧️"
    },

    57: {
        description: "Heavy Freezing Drizzle",
        icon: "🌧️"
    },

    61: {
        description: "Light Rain",
        icon: "🌦️"
    },

    63: {
        description: "Moderate Rain",
        icon: "🌧️"
    },

    65: {
        description: "Heavy Rain",
        icon: "🌧️"
    },

    66: {
        description: "Freezing Rain",
        icon: "🌧️"
    },

    67: {
        description: "Heavy Freezing Rain",
        icon: "🌧️"
    },

    71: {
        description: "Light Snow",
        icon: "🌨️"
    },

    73: {
        description: "Moderate Snow",
        icon: "❄️"
    },

    75: {
        description: "Heavy Snow",
        icon: "❄️"
    },

    77: {
        description: "Snow Grains",
        icon: "❄️"
    },

    80: {
        description: "Light Rain Showers",
        icon: "🌦️"
    },

    81: {
        description: "Moderate Rain Showers",
        icon: "🌧️"
    },

    82: {
        description: "Violent Rain Showers",
        icon: "⛈️"
    },

    85: {
        description: "Light Snow Showers",
        icon: "🌨️"
    },

    86: {
        description: "Heavy Snow Showers",
        icon: "❄️"
    },

    95: {
        description: "Thunderstorm",
        icon: "⛈️"
    },

    96: {
        description: "Thunderstorm With Hail",
        icon: "⛈️"
    },

    99: {
        description: "Severe Thunderstorm",
        icon: "⛈️"
    }
};


/* =========================================================
   INITIALIZATION
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    applyTheme();

    updateUnitButton();

    renderFavorites();

    const lastLocation =
        localStorage.getItem("lastWeatherLocation");

    if (lastLocation) {

        elements.searchInput.value = lastLocation;

        loadWeatherBySearch(lastLocation);

    } else {

        loadWeatherBySearch("Chennai");
    }
});


/* =========================================================
   SEARCH EVENT
   ========================================================= */

elements.searchForm.addEventListener(
    "submit",
    async (event) => {

        event.preventDefault();

        const query =
            elements.searchInput.value.trim();

        if (!query) {

            showStatus(
                "Please enter a city, area or postal code."
            );

            return;
        }

        await loadWeatherBySearch(query);
    }
);


/* =========================================================
   WORLDWIDE LOCATION SEARCH
   ========================================================= */

async function searchLocations(query) {

    const url =
        `${GEO_API}?name=${encodeURIComponent(query)}` +
        `&count=10` +
        `&language=en` +
        `&format=json`;

    const response =
        await fetch(url);

    if (!response.ok) {

        throw new Error(
            "Unable to connect to the location service."
        );
    }

    const data =
        await response.json();

    if (
        !data.results ||
        data.results.length === 0
    ) {

        throw new Error(
            `No location found for "${query}".`
        );
    }

    return data.results;
}


/* =========================================================
   SEARCH + DISPLAY LOCATION RESULTS
   ========================================================= */

async function loadWeatherBySearch(query) {

    showLoading(true);

    clearStatus();

    elements.searchResults.innerHTML = "";

    try {

        const locations =
            await searchLocations(query);

        showLocationResults(locations);

        showStatus(
            `${locations.length} matching location(s) found. Select one.`
        );

    } catch (error) {

        showError(error.message);

    } finally {

        showLoading(false);
    }
}


/* =========================================================
   DISPLAY MULTIPLE LOCATIONS
   ========================================================= */

function showLocationResults(locations) {

    elements.searchResults.innerHTML = "";

    locations.forEach((location) => {

        const card =
            document.createElement("div");

        card.className = "location-result";

        card.tabIndex = 0;

        const country =
            location.country || "Unknown country";

        const admin =
            location.admin1 || "";

        const latitude =
            Number(location.latitude).toFixed(4);

        const longitude =
            Number(location.longitude).toFixed(4);

        const population =
            location.population
                ? `Population: ${location.population.toLocaleString()}`
                : "Population information unavailable";

        card.innerHTML = `

            <strong>
                📍 ${escapeHTML(location.name)}
            </strong>

            <span>
                ${escapeHTML(admin)}
                ${admin ? ", " : ""}
                ${escapeHTML(country)}
            </span>

            <small>
                ${latitude}°, ${longitude}°
                • ${population}
            </small>

        `;

        card.addEventListener(
            "click",
            () => selectLocation(location)
        );

        card.addEventListener(
            "keydown",
            (event) => {

                if (
                    event.key === "Enter" ||
                    event.key === " "
                ) {

                    event.preventDefault();

                    selectLocation(location);
                }
            }
        );

        elements.searchResults.appendChild(card);
    });
}


/* =========================================================
   SELECT LOCATION
   ========================================================= */

async function selectLocation(location) {

    elements.searchResults.innerHTML = "";

    clearStatus();

    showLoading(true);

    try {

        state.location = location;

        const weather =
            await getWeather(
                location.latitude,
                location.longitude
            );

        state.weather = weather;

        localStorage.setItem(
            "lastWeatherLocation",
            location.name
        );

        renderWeather(
            location,
            weather
        );

        addFavorite(location);

    } catch (error) {

        showError(
            "Weather information could not be loaded. " +
            error.message
        );

    } finally {

        showLoading(false);
    }
}


/* =========================================================
   WEATHER API
   ========================================================= */

async function getWeather(latitude, longitude) {

    if (state.controller) {

        state.controller.abort();
    }

    state.controller =
        new AbortController();

    const params =
        new URLSearchParams({

            latitude: latitude,

            longitude: longitude,

            current:
                [
                    "temperature_2m",
                    "relative_humidity_2m",
                    "apparent_temperature",
                    "weather_code",
                    "cloud_cover",
                    "pressure_msl",
                    "wind_speed_10m",
                    "wind_direction_10m",
                    "precipitation"
                ].join(","),

            hourly:
                [
                    "temperature_2m",
                    "relative_humidity_2m",
                    "weather_code",
                    "precipitation_probability",
                    "wind_speed_10m",
                    "visibility",
                    "uv_index"
                ].join(","),

            daily:
                [
                    "weather_code",
                    "temperature_2m_max",
                    "temperature_2m_min",
                    "sunrise",
                    "sunset",
                    "precipitation_probability_max"
                ].join(","),

            timezone: "auto",

            forecast_days: "7"
        });


    const url =
        `${WEATHER_API}?${params.toString()}`;


    const response =
        await fetch(
            url,
            {
                signal:
                    state.controller.signal
            }
        );


    if (!response.ok) {

        throw new Error(
            `Weather API error: ${response.status}`
        );
    }


    const data =
        await response.json();


    if (!data.current) {

        throw new Error(
            "Weather data is unavailable."
        );
    }


    return data;
}


/* =========================================================
   RENDER MAIN WEATHER
   ========================================================= */

function renderWeather(location, data) {

    const current =
        data.current;

    const daily =
        data.daily;

    elements.dashboard.classList.remove(
        "hidden"
    );


    /* Location */

    elements.locationName.textContent =
        location.name;


    const details = [

        location.admin1,

        location.country,

        location.country_code

    ].filter(Boolean);


    elements.locationDetails.textContent =
        details.join(" • ");


    /* Time */

    updateLocalTime(
        data.timezone
    );


    elements.timezone.textContent =
        data.timezone || "--";


    /* Weather */

    const weather =
        getWeatherDescription(
            current.weather_code
        );


    elements.weatherIcon.textContent =
        weather.icon;


    elements.weatherDescription.textContent =
        weather.description;


    elements.temperature.textContent =
        formatTemperature(
            current.temperature_2m
        );


    elements.feelsLike.textContent =
        `Feels like ${formatTemperature(
            current.apparent_temperature
        )}`;


    /* Metrics */

    elements.humidity.textContent =
        `${current.relative_humidity_2m}%`;


    elements.wind.textContent =
        formatWind(
            current.wind_speed_10m
        );


    elements.windDirection.textContent =
        `${getWindDirection(
            current.wind_direction_10m
        )} (${Math.round(
            current.wind_direction_10m
        )}°)`;


    elements.cloud.textContent =
        `${current.cloud_cover}%`;


    elements.rain.textContent =
        `${current.precipitation} mm`;


    elements.pressure.textContent =
        `${Math.round(
            current.pressure_msl
        )} hPa`;


    /* Sunrise / sunset */

    elements.sunrise.textContent =
        formatTime(
            daily.sunrise[0]
        );


    elements.sunset.textContent =
        formatTime(
            daily.sunset[0]
        );


    /* Extra metrics */

    const currentHour =
        findCurrentHour(
            data.hourly.time
        );


    if (currentHour >= 0) {

        elements.visibility.textContent =
            formatVisibility(
                data.hourly.visibility[
                    currentHour
                ]
            );


        elements.uv.textContent =
            data.hourly.uv_index[
                currentHour
            ].toFixed(1);
    }


    /* Forecasts */

    renderHourlyForecast(
        data.hourly
    );


    renderDailyForecast(
        data.daily
    );


    elements.lastUpdated.textContent =
        new Date().toLocaleTimeString();


    updateFavoriteButton();

    updateWeatherBackground(
        current.weather_code
    );
}


/* =========================================================
   HOURLY FORECAST
   ========================================================= */

function renderHourlyForecast(hourly) {

    elements.hourlyForecast.innerHTML = "";

    const currentHour =
        findCurrentHour(
            hourly.time
        );


    if (currentHour < 0) return;


    const start =
        currentHour;


    const end =
        Math.min(
            start + 24,
            hourly.time.length
        );


    for (
        let i = start;
        i < end;
        i++
    ) {

        const card =
            document.createElement("article");

        card.className =
            "hour-card";


        const weather =
            getWeatherDescription(
                hourly.weather_code[i]
            );


        const time =
            new Date(
                hourly.time[i]
            );


        const probability =
            hourly.precipitation_probability[i];


        card.innerHTML = `

            <div class="time">
                ${formatHour(time)}
            </div>

            <div class="icon">
                ${weather.icon}
            </div>

            <div class="temp">
                ${formatTemperature(
                    hourly.temperature_2m[i]
                )}
            </div>

            <div class="time">
                💧 ${probability ?? 0}%
            </div>

        `;


        elements.hourlyForecast.appendChild(
            card
        );
    }
}


/* =========================================================
   DAILY FORECAST
   ========================================================= */

function renderDailyForecast(daily) {

    elements.dailyForecast.innerHTML = "";


    for (
        let i = 0;
        i < daily.time.length;
        i++
    ) {

        const card =
            document.createElement("article");

        card.className =
            "day-card";


        const weather =
            getWeatherDescription(
                daily.weather_code[i]
            );


        const date =
            new Date(
                `${daily.time[i]}T12:00:00`
            );


        card.innerHTML = `

            <div class="day">
                ${i === 0
                    ? "Today"
                    : date.toLocaleDateString(
                        undefined,
                        { weekday: "short" }
                    )
                }
            </div>

            <div class="date">
                ${date.toLocaleDateString(
                    undefined,
                    {
                        day: "numeric",
                        month: "short"
                    }
                )}
            </div>

            <div class="icon">
                ${weather.icon}
            </div>

            <div class="description">
                ${weather.description}
            </div>

            <div class="temps">

                <span class="high">
                    ${formatTemperature(
                        daily.temperature_2m_max[i]
                    )}
                </span>

                <span class="low">
                    ${formatTemperature(
                        daily.temperature_2m_min[i]
                    )}
                </span>

            </div>

        `;


        elements.dailyForecast.appendChild(
            card
        );
    }
}


/* =========================================================
   GELOCATION
   ========================================================= */

elements.locationBtn.addEventListener(
    "click",
    () => {

        if (!navigator.geolocation) {

            showError(
                "Geolocation is not supported by your browser."
            );

            return;
        }


        showLoading(true);

        navigator.geolocation.getCurrentPosition(

            async (position) => {

                try {

                    const latitude =
                        position.coords.latitude;

                    const longitude =
                        position.coords.longitude;


                    const weather =
                        await getWeather(
                            latitude,
                            longitude
                        );


                    state.location = {

                        name: "Your Location",

                        latitude,

                        longitude,

                        country: "",

                        admin1: ""
                    };


                    state.weather =
                        weather;


                    renderWeather(
                        state.location,
                        weather
                    );


                    showStatus(
                        "Weather loaded using your current location."
                    );

                } catch (error) {

                    showError(
                        error.message
                    );

                } finally {

                    showLoading(false);
                }
            },

            () => {

                showLoading(false);

                showError(
                    "Unable to access your location. " +
                    "Please allow location permission."
                );
            }
        );
    }
);


/* =========================================================
   TEMPERATURE CONVERSION
   ========================================================= */

function convertTemperature(
    celsius
) {

    if (state.unit === "fahrenheit") {

        return (
            celsius * 9 / 5
        ) + 32;
    }

    return celsius;
}


function formatTemperature(
    celsius
) {

    const value =
        convertTemperature(
            Number(celsius)
        );


    return `${Math.round(value)}°`;
}


/* =========================================================
   WIND CONVERSION
   ========================================================= */

function formatWind(
    kmh
) {

    if (
        state.unit === "fahrenheit"
    ) {

        const mph =
            Number(kmh) * 0.621371;

        return `${mph.toFixed(1)} mph`;
    }


    return `${Number(kmh).toFixed(1)} km/h`;
}


/* =========================================================
   VISIBILITY
   ========================================================= */

function formatVisibility(
    meters
) {

    if (!meters) {

        return "--";
    }


    const km =
        meters / 1000;


    return `${km.toFixed(1)} km`;
}


/* =========================================================
   UNIT TOGGLE
   ========================================================= */

elements.unitToggle.addEventListener(
    "click",
    () => {

        state.unit =
            state.unit === "celsius"
                ? "fahrenheit"
                : "celsius";


        localStorage.setItem(
            "weatherUnit",
            state.unit
        );


        updateUnitButton();


        if (
            state.location &&
            state.weather
        ) {

            renderWeather(
                state.location,
                state.weather
            );
        }
    }
);


function updateUnitButton() {

    elements.unitToggle.textContent =
        state.unit === "celsius"
            ? "°C"
            : "°F";
}


/* =========================================================
   THEME
   ========================================================= */

elements.themeToggle.addEventListener(
    "click",
    () => {

        state.theme =
            state.theme === "dark"
                ? "light"
                : "dark";


        localStorage.setItem(
            "weatherTheme",
            state.theme
        );


        applyTheme();
    }
);


function applyTheme() {

    if (state.theme === "light") {

        document.body.classList.add(
            "light-theme"
        );

        elements.themeToggle.textContent =
            "☀️";

    } else {

        document.body.classList.remove(
            "light-theme"
        );

        elements.themeToggle.textContent =
            "🌙";
    }
}


/* =========================================================
   FAVORITES
   ========================================================= */

function addFavorite(location) {

    const exists =
        state.favorites.some(
            favorite =>
                favorite.latitude ===
                    location.latitude &&
                favorite.longitude ===
                    location.longitude
        );


    if (exists) {

        renderFavorites();

        return;
    }


    state.favorites.unshift({

        name: location.name,

        country:
            location.country || "",

        admin1:
            location.admin1 || "",

        latitude:
            location.latitude,

        longitude:
            location.longitude
    });


    state.favorites =
        state.favorites.slice(0, 8);


    saveFavorites();

    renderFavorites();
}


function saveFavorites() {

    localStorage.setItem(
        "weatherFavorites",
        JSON.stringify(
            state.favorites
        )
    );
}


function renderFavorites() {

    elements.favorites.innerHTML = "";


    if (
        state.favorites.length === 0
    ) {

        elements.favorites.innerHTML = `

            <p style="color: var(--muted);">
                Search a location to add it
                to your favorites.
            </p>

        `;

        return;
    }


    state.favorites.forEach(
        (favorite, index) => {

            const item =
                document.createElement("div");

            item.className =
                "favorite";


            const button =
                document.createElement("button");

            button.textContent =
                "×";

            button.title =
                "Remove favorite";


            button.addEventListener(
                "click",
                (event) => {

                    event.stopPropagation();

                    removeFavorite(index);
                }
            );


            item.innerHTML = `

                <span>
                    ⭐ ${escapeHTML(
                        favorite.name
                    )}
                </span>

            `;


            item.addEventListener(
                "click",
                () => {

                    selectLocation(
                        favorite
                    );
                }
            );


            item.appendChild(button);

            elements.favorites.appendChild(
                item
            );
        }
    );
}


function removeFavorite(index) {

    state.favorites.splice(
        index,
        1
    );

    saveFavorites();

    renderFavorites();
}


function updateFavoriteButton() {

    renderFavorites();
}


/* =========================================================
   WEATHER DESCRIPTION
   ========================================================= */

function getWeatherDescription(
    code
) {

    return (
        weatherCodes[code] || {

            description: "Unknown Weather",

            icon: "🌡️"
        }
    );
}


/* =========================================================
   WIND DIRECTION
   ========================================================= */

function getWindDirection(
    degrees
) {

    const directions = [

        "N",
        "NE",
        "E",
        "SE",
        "S",
        "SW",
        "W",
        "NW"
    ];


    const index =
        Math.round(
            degrees / 45
        ) % 8;


    return directions[index];
}


/* =========================================================
   CURRENT HOURLY INDEX
   ========================================================= */

function findCurrentHour(
    times
) {

    const now =
        new Date();


    let closestIndex = 0;

    let smallestDifference =
        Infinity;


    times.forEach(
        (time, index) => {

            const difference =
                Math.abs(
                    new Date(time).getTime()
                    -
                    now.getTime()
                );


            if (
                difference <
                smallestDifference
            ) {

                smallestDifference =
                    difference;

                closestIndex =
                    index;
            }
        }
    );


    return closestIndex;
}


/* =========================================================
   TIME FORMATTING
   ========================================================= */

function formatTime(
    value
) {

    if (!value) return "--";


    const date =
        new Date(value);


    return date.toLocaleTimeString(
        undefined,
        {
            hour: "numeric",
            minute: "2-digit"
        }
    );
}


function formatHour(
    date
) {

    return date.toLocaleTimeString(
        undefined,
        {
            hour: "numeric"
        }
    );
}


/* =========================================================
   LOCAL TIME
   ========================================================= */

function updateLocalTime(
    timezone
) {

    if (!timezone) {

        elements.localTime.textContent =
            "--";

        return;
    }


    try {

        const time =
            new Intl.DateTimeFormat(
                undefined,
                {
                    timeZone: timezone,

                    hour: "numeric",

                    minute: "2-digit",

                    second: "2-digit"
                }
            ).format(
                new Date()
            );


        elements.localTime.textContent =
            time;

    } catch {

        elements.localTime.textContent =
            "--";
    }
}


/* =========================================================
   UPDATE LOCAL CLOCK
   ========================================================= */

setInterval(
    () => {

        if (
            state.location &&
            state.weather
        ) {

            updateLocalTime(
                state.weather.timezone
            );
        }

    },
    1000
);


/* =========================================================
   WEATHER BACKGROUND
   ========================================================= */

function updateWeatherBackground(
    code
) {

    document.body.dataset.weather =
        code;
}


/* =========================================================
   LOADING
   ========================================================= */

function showLoading(
    show
) {

    if (show) {

        elements.loading.classList.remove(
            "hidden"
        );

        elements.dashboard.classList.add(
            "hidden"
        );

    } else {

        elements.loading.classList.add(
            "hidden"
        );
    }
}


/* =========================================================
   STATUS
   ========================================================= */

function showStatus(
    message
) {

    elements.status.textContent =
        message;
}


function clearStatus() {

    elements.status.textContent =
        "";
}


function showError(
    message
) {

    elements.status.textContent =
        `⚠️ ${message}`;

    elements.status.style.color =
        "#fb7185";
}


/* =========================================================
   HTML SECURITY
   ========================================================= */

function escapeHTML(
    value
) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}