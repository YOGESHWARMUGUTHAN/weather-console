/* =========================================================
   WEATHERSPHERE - MAIN APPLICATION
========================================================= */

import { initRouter, navigate } from "./router.js";

import {
    searchLocations,
    getWeather,
    createWeatherCacheKey
} from "./api.js";

import {
    state,
    setState
} from "./state.js";

import {
    loadSettings,
    saveSettings,
    loadFavorites,
    saveFavorites,
    loadLastLocation,
    cacheWeather,
    getCachedWeather
} from "./storage.js";


const app = document.getElementById("app");


/* =========================================================
   ROUTING / PAGE LOADING
========================================================= */

async function renderPage(page) {

    try {

        const response = await fetch(
            `pages/${page}.html`
        );

        if (!response.ok) {
            throw new Error(
                `Cannot load pages/${page}.html`
            );
        }

        const html = await response.text();

        app.innerHTML = html;


        if (page === "home") {
            initializeHome();
        }

        else if (page === "forecast") {
            initializeForecast();
        }

        else if (page === "favorites") {
            initializeFavoritesPage();
        }

        else if (page === "about") {
            initializeAbout();
        }

    } catch (error) {

        console.error(error);

        app.innerHTML = `
            <section class="page">
                <div class="empty-page glass-card">

                    <div class="empty-icon">
                        ⚠️
                    </div>

                    <h2>
                        Page Loading Error
                    </h2>

                    <p>
                        ${escapeHTML(error.message)}
                    </p>

                    <a href="#/home"
                       class="primary-link">
                        Return Home
                    </a>

                </div>
            </section>
        `;
    }
}


/* =========================================================
   HOME
========================================================= */

function initializeHome() {

    setupSearch();

    setupLocationButton();

    setupTheme();

    setupUnitToggle();

    setupFavoriteButton();

    initializeFavorites();

    loadInitialLocation();
}


/* =========================================================
   SEARCH
========================================================= */

function setupSearch() {

    const form =
        document.getElementById("searchForm");

    const input =
        document.getElementById("searchInput");


    if (!form || !input) {
        return;
    }


    form.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            const query =
                input.value.trim();


            if (!query) {

                showStatus(
                    "Please enter a city or area.",
                    "error"
                );

                return;
            }


            await searchWeather(query);
        }
    );
}


async function searchWeather(query) {

    const results =
        document.getElementById(
            "searchResults"
        );


    try {

        showLoading(true);


        showStatus(
            `Searching worldwide for "${query}"...`,
            "info"
        );


        const locations =
            await searchLocations(query);


        showLoading(false);


        if (!locations.length) {

            if (results) {

                results.innerHTML = `
                    <div class="search-empty">
                        🌍 No locations found.
                    </div>
                `;

            }


            showStatus(
                "No matching locations found.",
                "error"
            );

            return;
        }


        displaySearchResults(
            locations
        );


        showStatus(
            `${locations.length} location(s) found.`,
            "success"
        );

    }

    catch (error) {

        console.error(error);

        showLoading(false);

        showStatus(
            "Unable to search locations.",
            "error"
        );
    }
}


/* =========================================================
   SEARCH RESULTS
========================================================= */

function displaySearchResults(
    locations
) {

    const container =
        document.getElementById(
            "searchResults"
        );


    if (!container) {
        return;
    }


    container.innerHTML = "";


    locations.forEach(location => {

        const button =
            document.createElement("button");


        button.type = "button";

        button.className =
            "search-result-item";


        button.innerHTML = `

            <span class="result-icon">
                📍
            </span>

            <span class="result-text">

                <strong>
                    ${escapeHTML(
                        location.name
                    )}
                </strong>

                <small>
                    ${
                        location.admin1
                            ? escapeHTML(
                                location.admin1
                            ) + ", "
                            : ""
                    }

                    ${escapeHTML(
                        location.country || ""
                    )}
                </small>

            </span>

            <span>
                →
            </span>

        `;


        button.addEventListener(
            "click",
            () => selectLocation(location)
        );


        container.appendChild(button);

    });
}


/* =========================================================
   SELECT LOCATION
========================================================= */

async function selectLocation(location) {

    try {

        showLoading(true);


        setState({
            currentLocation: location,
            loading: true
        });


        saveLastLocation(location);


        const cacheKey =
            createWeatherCacheKey(
                location.latitude,
                location.longitude
            );


        let weather =
            getCachedWeather(cacheKey);


        if (!weather) {

            weather =
                await getWeather(
                    location.latitude,
                    location.longitude
                );


            cacheWeather(
                cacheKey,
                weather
            );
        }


        setState({
            weather,
            loading: false
        });


        renderWeather();


        updateFavoriteButton();


        showLoading(false);


        showStatus(
            `Weather loaded for ${location.name}.`,
            "success"
        );


        const results =
            document.getElementById(
                "searchResults"
            );


        if (results) {
            results.innerHTML = "";
        }


    }

    catch (error) {

        console.error(error);

        setState({
            loading: false
        });

        showLoading(false);

        showStatus(
            "Unable to load weather data.",
            "error"
        );
    }
}


/* =========================================================
   RENDER WEATHER
========================================================= */

function renderWeather() {

    const weather =
        state.weather;

    const location =
        state.currentLocation;


    if (!weather || !location) {
        return;
    }


    const current =
        weather.current;

    const daily =
        weather.daily;

    const hourly =
        weather.hourly;


    if (!current) {
        return;
    }


    setText(
        "locationName",
        location.name || "Unknown Location"
    );


    setText(
        "locationDetails",
        [
            location.admin1,
            location.country
        ]
        .filter(Boolean)
        .join(", ")
    );


    setText(
        "timezone",
        weather.timezone || "--"
    );


    updateLocalClock();


    setText(
        "temperature",
        formatTemperature(
            current.temperature_2m
        )
    );


    setText(
        "feelsLike",
        formatTemperature(
            current.apparent_temperature
        )
    );


    setText(
        "weatherIcon",
        getWeatherIcon(
            current.weather_code
        )
    );


    setText(
        "weatherDescription",
        getWeatherDescription(
            current.weather_code
        )
    );


    setText(
        "humidity",
        `${current.relative_humidity_2m ?? "--"}%`
    );


    setText(
        "wind",
        `${current.wind_speed_10m ?? "--"} km/h`
    );


    setText(
        "windDirection",
        getWindDirection(
            current.wind_direction_10m
        )
    );


    setText(
        "cloud",
        `${current.cloud_cover ?? "--"}%`
    );


    setText(
        "rain",
        `${current.precipitation ?? 0} mm`
    );


    setText(
        "pressure",
        `${Math.round(
            current.pressure_msl ?? 0
        )} hPa`
    );


    /* Current hourly values */

    if (hourly?.time) {

        const index =
            findCurrentHourIndex(
                hourly.time
            );


        if (index >= 0) {

            const visibility =
                hourly.visibility?.[index];


            const uv =
                hourly.uv_index?.[index];


            setText(
                "visibility",
                visibility != null
                    ? `${(
                        visibility / 1000
                    ).toFixed(1)} km`
                    : "--"
            );


            setText(
                "uv",
                uv != null
                    ? Number(uv).toFixed(1)
                    : "--"
            );
        }
    }


    if (daily) {
        renderSunTimes(daily);
    }


    if (hourly) {
        renderHourlyForecast();
    }


    if (daily) {
        renderDailyForecast();
    }


    setText(
        "lastUpdated",
        `Updated ${new Date().toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit"
        })}`
    );


    const dashboard =
        document.getElementById(
            "weatherDashboard"
        );


    if (dashboard) {
        dashboard.classList.remove("hidden");
    }
}


/* =========================================================
   HOME HOURLY
========================================================= */

function renderHourlyForecast() {

    const container =
        document.getElementById(
            "hourlyForecast"
        );


    if (
        !container ||
        !state.weather?.hourly
    ) {
        return;
    }


    const hourly =
        state.weather.hourly;


    const startIndex =
        findCurrentHourIndex(
            hourly.time
        );


    const start =
        startIndex >= 0
            ? startIndex
            : 0;


    const end =
        Math.min(
            start + 24,
            hourly.time.length
        );


    container.innerHTML = "";


    for (
        let i = start;
        i < end;
        i++
    ) {

        const date =
            new Date(
                hourly.time[i]
            );


        const card =
            document.createElement("div");


        card.className =
            "forecast-hour-card";


        card.innerHTML = `

            <div class="hour-time">
                ${
                    i === start
                        ? "NOW"
                        : date.toLocaleTimeString(
                            [],
                            {
                                hour: "numeric",
                                minute: "2-digit"
                            }
                        )
                }
            </div>

            <div class="hour-icon">
                ${getWeatherIcon(
                    hourly.weather_code?.[i]
                )}
            </div>

            <div class="hour-temp">
                ${formatTemperature(
                    hourly.temperature_2m?.[i]
                )}
            </div>

            <div class="hour-condition">
                ${getWeatherDescription(
                    hourly.weather_code?.[i]
                )}
            </div>

            <div class="hour-details">

                💧 ${
                    hourly.relative_humidity_2m?.[i]
                    ?? "--"
                }%

            </div>

            <div class="hour-details">

                💨 ${
                    hourly.wind_speed_10m?.[i]
                    ?? "--"
                } km/h

            </div>

            <div class="hour-details">

                🌧️ ${
                    hourly.precipitation_probability?.[i]
                    ?? 0
                }%

            </div>

        `;


        container.appendChild(card);
    }
}


/* =========================================================
   HOME DAILY
========================================================= */

function renderDailyForecast() {

    const container =
        document.getElementById(
            "dailyForecast"
        );


    if (
        !container ||
        !state.weather?.daily
    ) {
        return;
    }


    const daily =
        state.weather.daily;


    container.innerHTML = "";


    for (
        let i = 0;
        i < daily.time.length;
        i++
    ) {

        const date =
            new Date(
                daily.time[i]
            );


        const card =
            document.createElement("div");


        card.className =
            "forecast-day-card";


        card.innerHTML = `

            <div>

                <div class="day-name">
                    ${
                        i === 0
                            ? "Today"
                            : date.toLocaleDateString(
                                [],
                                {
                                    weekday:
                                        "long"
                                }
                            )
                    }
                </div>

                <div class="day-date">
                    ${
                        date.toLocaleDateString(
                            [],
                            {
                                day:
                                    "numeric",
                                month:
                                    "short"
                            }
                        )
                    }
                </div>

            </div>


            <div class="day-icon">

                ${getWeatherIcon(
                    daily.weather_code?.[i]
                )}

            </div>


            <div class="day-temperature">

                <span class="day-max">

                    ${formatTemperature(
                        daily.temperature_2m_max?.[i]
                    )}

                </span>

                <span class="day-min">

                    ${formatTemperature(
                        daily.temperature_2m_min?.[i]
                    )}

                </span>

            </div>


            <div class="day-info">

                ${getWeatherDescription(
                    daily.weather_code?.[i]
                )}

            </div>


            <div class="day-info">

                🌧️ ${
                    daily.precipitation_probability_max?.[i]
                    ?? 0
                }%

            </div>

        `;


        container.appendChild(card);
    }
}


/* =========================================================
   FORECAST PAGE
========================================================= */

function initializeForecast() {

    const content =
        document.getElementById(
            "forecastContent"
        );


    if (!content) {
        return;
    }


    if (
        !state.currentLocation ||
        !state.weather
    ) {

        content.innerHTML = `

            <div class="empty-page glass-card">

                <div class="empty-icon">
                    📊
                </div>

                <h3>
                    Forecast Center
                </h3>

                <p>
                    Search for a location from
                    the Home page to view detailed
                    weather forecasts.
                </p>

                <a
                    href="#/home"
                    class="primary-link"
                >
                    Search Location
                </a>

            </div>

        `;

        return;
    }


    renderForecastPage();
}


/* =========================================================
   FULL FORECAST PAGE
========================================================= */

function renderForecastPage() {

    const content =
        document.getElementById(
            "forecastContent"
        );


    if (!content) {
        return;
    }


    const location =
        state.currentLocation;

    const hourly =
        state.weather.hourly;

    const daily =
        state.weather.daily;


    content.innerHTML = `

        <div class="forecast-location-card glass-card">

            <div>

                <span class="page-label">
                    CURRENT LOCATION
                </span>

                <h3>
                    📍 ${escapeHTML(
                        location.name
                    )}
                </h3>

                <p>
                    ${
                        location.admin1
                            ? escapeHTML(
                                location.admin1
                            ) + ", "
                            : ""
                    }

                    ${escapeHTML(
                        location.country || ""
                    )}
                </p>

            </div>


            <div class="forecast-current-temp">

                ${formatTemperature(
                    state.weather.current
                        ?.temperature_2m
                )}

            </div>

        </div>


        <div class="section-heading">

            <span>
                HOURLY
            </span>

            <h3>
                Next 24 Hours
            </h3>

        </div>


        <div class="forecast-hour-grid">

            ${
                hourly
                    ? createForecastHourlyCards(
                        hourly
                    )
                    : ""
            }

        </div>


        <div class="section-heading">

            <span>
                DAILY
            </span>

            <h3>
                7-Day Forecast
            </h3>

        </div>


        <div class="forecast-daily-grid">

            ${
                daily
                    ? createForecastDailyCards(
                        daily
                    )
                    : ""
            }

        </div>


        <div class="section-heading">

            <span>
                WEATHER ANALYTICS
            </span>

            <h3>
                Forecast Summary
            </h3>

        </div>


        <div class="analytics-grid">

            ${createAnalyticsCards()}

        </div>

    `;
}


/* =========================================================
   FORECAST HOURLY CARDS
========================================================= */

function createForecastHourlyCards(
    hourly
) {

    const start =
        findCurrentHourIndex(
            hourly.time
        );


    const first =
        start >= 0 ? start : 0;


    const end =
        Math.min(
            first + 24,
            hourly.time.length
        );


    let html = "";


    for (
        let i = first;
        i < end;
        i++
    ) {

        const date =
            new Date(
                hourly.time[i]
            );


        html += `

            <div class="forecast-hour-card">

                <div class="hour-time">

                    ${
                        i === first
                            ? "NOW"
                            : date.toLocaleTimeString(
                                [],
                                {
                                    hour:
                                        "numeric",
                                    minute:
                                        "2-digit"
                                }
                            )
                    }

                </div>


                <div class="hour-icon">

                    ${getWeatherIcon(
                        hourly.weather_code?.[i]
                    )}

                </div>


                <div class="hour-temp">

                    ${formatTemperature(
                        hourly.temperature_2m?.[i]
                    )}

                </div>


                <div class="hour-condition">

                    ${getWeatherDescription(
                        hourly.weather_code?.[i]
                    )}

                </div>


                <div class="hour-details">

                    💧 ${
                        hourly.relative_humidity_2m?.[i]
                        ?? "--"
                    }%

                </div>


                <div class="hour-details">

                    💨 ${
                        hourly.wind_speed_10m?.[i]
                        ?? "--"
                    } km/h

                </div>


                <div class="hour-details">

                    🌧️ ${
                        hourly.precipitation_probability?.[i]
                        ?? 0
                    }%

                </div>

            </div>

        `;
    }


    return html;
}


/* =========================================================
   FORECAST DAILY CARDS
========================================================= */

function createForecastDailyCards(
    daily
) {

    let html = "";


    for (
        let i = 0;
        i < daily.time.length;
        i++
    ) {

        const date =
            new Date(
                daily.time[i]
            );


        const dayName =
            i === 0
                ? "Today"
                : date.toLocaleDateString(
                    [],
                    {
                        weekday:
                            "long"
                    }
                );


        html += `

            <div class="forecast-day-card">

                <div>

                    <div class="day-name">
                        ${dayName}
                    </div>

                    <div class="day-date">

                        ${
                            date.toLocaleDateString(
                                [],
                                {
                                    day:
                                        "numeric",
                                    month:
                                        "short"
                                }
                            )
                        }

                    </div>

                </div>


                <div class="day-icon">

                    ${getWeatherIcon(
                        daily.weather_code?.[i]
                    )}

                </div>


                <div class="day-temperature">

                    <span class="day-max">

                        ${formatTemperature(
                            daily.temperature_2m_max?.[i]
                        )}

                    </span>

                    <span class="day-min">

                        ${formatTemperature(
                            daily.temperature_2m_min?.[i]
                        )}

                    </span>

                </div>


                <div class="day-info">

                    ${getWeatherDescription(
                        daily.weather_code?.[i]
                    )}

                </div>


                <div class="day-info">

                    🌧️ Rain:

                    ${
                        daily
                            .precipitation_probability_max
                            ?. [i]
                        ?? 0
                    }%

                </div>


                <div class="day-info">

                    🌅 ${
                        formatTime(
                            daily.sunrise?.[i]
                        )
                    }

                </div>


                <div class="day-info">

                    🌇 ${
                        formatTime(
                            daily.sunset?.[i]
                        )
                    }

                </div>

            </div>

        `;
    }


    return html;
}


/* =========================================================
   ANALYTICS CARDS
========================================================= */

function createAnalyticsCards() {

    const daily =
        state.weather?.daily;


    if (!daily) {
        return "";
    }


    const max =
        Math.max(
            ...(
                daily.temperature_2m_max
                || []
            )
        );


    const min =
        Math.min(
            ...(
                daily.temperature_2m_min
                || []
            )
        );


    const rain =
        Math.max(
            ...(
                daily
                    .precipitation_probability_max
                || [0]
            )
        );


    const humidity =
        state.weather?.current
            ?.relative_humidity_2m
        ?? 0;


    return `

        <div class="metric-card">

            <div class="metric-icon">
                🔥
            </div>

            <div class="metric-title">
                Maximum Temperature
            </div>

            <div class="metric-value">
                ${formatTemperature(max)}
            </div>

        </div>


        <div class="metric-card">

            <div class="metric-icon">
                ❄️
            </div>

            <div class="metric-title">
                Minimum Temperature
            </div>

            <div class="metric-value">
                ${formatTemperature(min)}
            </div>

        </div>


        <div class="metric-card">

            <div class="metric-icon">
                💧
            </div>

            <div class="metric-title">
                Current Humidity
            </div>

            <div class="metric-value">
                ${humidity}%
            </div>

        </div>


        <div class="metric-card">

            <div class="metric-icon">
                🌧️
            </div>

            <div class="metric-title">
                Maximum Rain Probability
            </div>

            <div class="metric-value">
                ${rain}%
            </div>

        </div>

    `;
}


/* =========================================================
   FAVORITES
========================================================= */

function initializeFavorites() {

    const favorites =
        loadFavorites();


    setState({
        favorites:
            Array.isArray(favorites)
                ? favorites
                : []
    });
}


function setupFavoriteButton() {

    const button =
        document.getElementById(
            "favoriteCurrentBtn"
        );


    if (!button) {
        return;
    }


    updateFavoriteButton();


    button.addEventListener(
        "click",
        () => {

            if (!state.currentLocation) {

                showStatus(
                    "Search for a location first.",
                    "error"
                );

                return;
            }


            const location =
                state.currentLocation;


            const index =
                state.favorites.findIndex(
                    item =>
                        Number(
                            item.latitude
                        ) === Number(
                            location.latitude
                        ) &&
                        Number(
                            item.longitude
                        ) === Number(
                            location.longitude
                        )
                );


            if (index >= 0) {

                state.favorites.splice(
                    index,
                    1
                );


                saveFavorites(
                    state.favorites
                );


                setState({
                    favorites:
                        state.favorites
                });


                showStatus(
                    "Removed from favorites.",
                    "success"
                );

            }

            else {

                state.favorites.push(
                    location
                );


                saveFavorites(
                    state.favorites
                );


                setState({
                    favorites:
                        state.favorites
                });


                showStatus(
                    "Added to favorites.",
                    "success"
                );
            }


            updateFavoriteButton();

        }
    );
}


function updateFavoriteButton() {

    const button =
        document.getElementById(
            "favoriteCurrentBtn"
        );


    if (!button) {
        return;
    }


    if (!state.currentLocation) {

        button.textContent =
            "☆ Add to Favorites";

        return;
    }


    const exists =
        state.favorites.some(
            item =>
                Number(item.latitude) ===
                    Number(
                        state.currentLocation.latitude
                    ) &&
                Number(item.longitude) ===
                    Number(
                        state.currentLocation.longitude
                    )
        );


    button.textContent =
        exists
            ? "★ Remove from Favorites"
            : "☆ Add to Favorites";
}


/* =========================================================
   FAVORITES PAGE
========================================================= */

function initializeFavoritesPage() {

    initializeFavorites();

    renderFavoritesPage();
}


function renderFavoritesPage() {

    const container =
        document.getElementById(
            "favoritesPage"
        );


    if (!container) {
        return;
    }


    const favorites =
        state.favorites || [];


    if (!favorites.length) {

        container.innerHTML = `

            <div class="empty-page glass-card">

                <div class="empty-icon">
                    ⭐
                </div>

                <h3>
                    No Favorite Locations
                </h3>

                <p>
                    Add locations from the Home
                    page to see them here.
                </p>

                <a
                    href="#/home"
                    class="primary-link"
                >
                    Search Location
                </a>

            </div>

        `;

        return;
    }


    container.innerHTML = `

        <div class="favorites-grid">

            ${
                favorites.map(
                    (location, index) => `

                    <div class="favorite-card">

                        <div class="favorite-top">

                            <div class="favorite-location-icon">
                                📍
                            </div>

                            <button
                                class="favorite-remove"
                                data-index="${index}"
                            >
                                ✕
                            </button>

                        </div>


                        <h3>
                            ${escapeHTML(
                                location.name
                            )}
                        </h3>


                        <p>

                            ${
                                location.admin1
                                    ? escapeHTML(
                                        location.admin1
                                    ) + ", "
                                    : ""
                            }

                            ${escapeHTML(
                                location.country || ""
                            )}

                        </p>


                        <button
                            class="favorite-view"
                            data-index="${index}"
                        >
                            🌤️ View Weather
                        </button>

                    </div>

                `
                ).join("")
            }

        </div>

    `;


    container
        .querySelectorAll(
            ".favorite-view"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                async () => {

                    const index =
                        Number(
                            button.dataset.index
                        );


                    const location =
                        state.favorites[index];


                    if (!location) {
                        return;
                    }


                    navigate("/home");


                    setTimeout(
                        () => {
                            selectLocation(
                                location
                            );
                        },
                        300
                    );
                }
            );

        });


    container
        .querySelectorAll(
            ".favorite-remove"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const index =
                        Number(
                            button.dataset.index
                        );


                    state.favorites.splice(
                        index,
                        1
                    );


                    saveFavorites(
                        state.favorites
                    );


                    setState({
                        favorites:
                            state.favorites
                    });


                    renderFavoritesPage();
                }
            );

        });
}


/* =========================================================
   ABOUT
========================================================= */

function initializeAbout() {

    console.log(
        "WeatherSphere About page loaded."
    );
}


/* =========================================================
   GEOLOCATION
========================================================= */

function setupLocationButton() {

    const button =
        document.getElementById(
            "locationBtn"
        );


    if (!button) {
        return;
    }


    button.addEventListener(
        "click",
        () => {

            if (!navigator.geolocation) {

                showStatus(
                    "Geolocation is not supported.",
                    "error"
                );

                return;
            }


            showLoading(true);


            navigator.geolocation.getCurrentPosition(

                async position => {

                    const location = {

                        name:
                            "Current Location",

                        latitude:
                            position.coords.latitude,

                        longitude:
                            position.coords.longitude,

                        country:
                            "Detected Location",

                        country_code:
                            "GPS"

                    };


                    await selectLocation(
                        location
                    );

                },


                () => {

                    showLoading(false);


                    showStatus(
                        "Location access was denied.",
                        "error"
                    );

                }
            );

        }
    );
}


/* =========================================================
   INITIAL LOCATION
========================================================= */

async function loadInitialLocation() {

    const saved =
        loadLastLocation();


    if (saved) {

        await selectLocation(
            saved
        );

        return;
    }


    const chennai = {

        name:
            "Chennai",

        latitude:
            13.0827,

        longitude:
            80.2707,

        country:
            "India",

        country_code:
            "IN",

        admin1:
            "Tamil Nadu"

    };


    await selectLocation(
        chennai
    );
}


/* =========================================================
   THEME
========================================================= */

function setupTheme() {

    const button =
        document.getElementById(
            "themeToggle"
        );


    const settings =
        loadSettings();


    if (settings?.theme) {

        state.theme =
            settings.theme;
    }


    applyTheme();


    if (!button) {
        return;
    }


    button.addEventListener(
        "click",
        () => {

            state.theme =
                state.theme === "dark"
                    ? "light"
                    : "dark";


            applyTheme();


            saveSettings({

                theme:
                    state.theme,

                unit:
                    state.unit

            });
        }
    );
}


function applyTheme() {

    document.body.classList.toggle(
        "light-theme",
        state.theme === "light"
    );


    const button =
        document.getElementById(
            "themeToggle"
        );


    if (button) {

        button.textContent =
            state.theme === "dark"
                ? "☀️"
                : "🌙";
    }
}


/* =========================================================
   UNIT
========================================================= */

function setupUnitToggle() {

    const button =
        document.getElementById(
            "unitToggle"
        );


    const settings =
        loadSettings();


    if (settings?.unit) {

        state.unit =
            settings.unit;
    }


    updateUnitButton();


    if (!button) {
        return;
    }


    button.addEventListener(
        "click",
        () => {

            state.unit =
                state.unit === "celsius"
                    ? "fahrenheit"
                    : "celsius";


            updateUnitButton();


            saveSettings({

                theme:
                    state.theme,

                unit:
                    state.unit

            });


            if (state.weather) {
                renderWeather();
            }
        }
    );
}


function updateUnitButton() {

    const button =
        document.getElementById(
            "unitToggle"
        );


    if (!button) {
        return;
    }


    button.textContent =
        state.unit === "celsius"
            ? "°C"
            : "°F";
}


/* =========================================================
   WEATHER UTILITIES
========================================================= */

function formatTemperature(value) {

    if (
        value === null ||
        value === undefined
    ) {
        return "--";
    }


    let temperature =
        Number(value);


    if (
        state.unit ===
        "fahrenheit"
    ) {

        temperature =
            temperature * 9 / 5 + 32;
    }


    return `${Math.round(
        temperature
    )}°${
        state.unit === "celsius"
            ? "C"
            : "F"
    }`;
}


function getWeatherIcon(code) {

    if (code === 0) return "☀️";

    if (
        code === 1 ||
        code === 2
    ) return "🌤️";

    if (code === 3) return "☁️";

    if (
        code === 45 ||
        code === 48
    ) return "🌫️";

    if (
        code >= 51 &&
        code <= 57
    ) return "🌦️";

    if (
        code >= 61 &&
        code <= 67
    ) return "🌧️";

    if (
        code >= 71 &&
        code <= 77
    ) return "❄️";

    if (
        code >= 80 &&
        code <= 82
    ) return "🌦️";

    if (
        code >= 85 &&
        code <= 86
    ) return "🌨️";

    if (code >= 95) return "⛈️";

    return "🌤️";
}


function getWeatherDescription(code) {

    const descriptions = {

        0: "Clear Sky",
        1: "Mainly Clear",
        2: "Partly Cloudy",
        3: "Overcast",
        45: "Fog",
        48: "Rime Fog",
        51: "Light Drizzle",
        53: "Moderate Drizzle",
        55: "Dense Drizzle",
        56: "Freezing Drizzle",
        57: "Heavy Freezing Drizzle",
        61: "Light Rain",
        63: "Moderate Rain",
        65: "Heavy Rain",
        66: "Freezing Rain",
        67: "Heavy Freezing Rain",
        71: "Light Snow",
        73: "Moderate Snow",
        75: "Heavy Snow",
        77: "Snow Grains",
        80: "Light Showers",
        81: "Moderate Showers",
        82: "Heavy Showers",
        85: "Snow Showers",
        86: "Heavy Snow Showers",
        95: "Thunderstorm",
        96: "Thunderstorm with Hail",
        99: "Heavy Thunderstorm"

    };


    return (
        descriptions[code] ||
        "Unknown Weather"
    );
}


function getWindDirection(degrees) {

    if (
        degrees === null ||
        degrees === undefined
    ) {
        return "--";
    }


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


    return `${directions[index]} (${Math.round(
        degrees
    )}°)`;
}


function formatTime(value) {

    if (!value) {
        return "--";
    }


    const date =
        new Date(value);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return "--";
    }


    return date.toLocaleTimeString(
        [],
        {
            hour:
                "numeric",

            minute:
                "2-digit"
        }
    );
}


function findCurrentHourIndex(
    times
) {

    if (
        !Array.isArray(times) ||
        !times.length
    ) {
        return -1;
    }


    const now =
        Date.now();


    let closest =
        0;


    let difference =
        Infinity;


    times.forEach(
        (time, index) => {

            const currentDifference =
                Math.abs(
                    new Date(time).getTime()
                    - now
                );


            if (
                currentDifference <
                difference
            ) {

                difference =
                    currentDifference;

                closest =
                    index;
            }
        }
    );


    return closest;
}


/* =========================================================
   SUN
========================================================= */

function renderSunTimes(daily) {

    setText(
        "sunrise",
        formatTime(
            daily.sunrise?.[0]
        )
    );


    setText(
        "sunset",
        formatTime(
            daily.sunset?.[0]
        )
    );
}


/* =========================================================
   LOCAL CLOCK
========================================================= */

function updateLocalClock() {

    const element =
        document.getElementById(
            "localTime"
        );


    if (!element) {
        return;
    }


    if (!state.weather?.timezone) {

        element.textContent =
            "--";

        return;
    }


    try {

        element.textContent =
            new Intl.DateTimeFormat(
                "en-US",
                {
                    timeZone:
                        state.weather.timezone,

                    hour:
                        "numeric",

                    minute:
                        "2-digit",

                    second:
                        "2-digit",

                    hour12:
                        true
                }
            ).format(
                new Date()
            );

    }

    catch {

        element.textContent =
            "--";
    }
}


setInterval(
    updateLocalClock,
    1000
);


/* =========================================================
   UI
========================================================= */

function setText(
    id,
    value
) {

    const element =
        document.getElementById(id);


    if (element) {

        element.textContent =
            value ?? "--";
    }
}


function showLoading(show) {

    const element =
        document.getElementById(
            "loading"
        );


    if (!element) {
        return;
    }


    element.classList.toggle(
        "hidden",
        !show
    );
}


function showStatus(
    message,
    type = "info"
) {

    const element =
        document.getElementById(
            "status"
        );


    if (!element) {
        return;
    }


    element.textContent =
        message;


    element.className =
        `status ${type}`;


    element.classList.remove(
        "hidden"
    );


    clearTimeout(
        showStatus.timer
    );


    showStatus.timer =
        setTimeout(
            () => {

                element.classList.add(
                    "hidden"
                );

            },
            5000
        );
}


function escapeHTML(value) {

    return String(
        value ?? ""
    )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
}


/* =========================================================
   START
========================================================= */

initRouter(
    renderPage
);