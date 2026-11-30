// ==========================================
// WEATHERSPHERE - CLIENT SIDE ROUTER
// ==========================================

const routes = {
    home: "#/home",
    forecast: "#/forecast",
    favorites: "#/favorites",
    about: "#/about"
};


// ==========================================
// Navigate
// ==========================================

export function navigate(route) {

    if (!route.startsWith("#/")) {
        route = `#/${route}`;
    }

    window.location.hash = route;
}


// ==========================================
// Get Current Route
// ==========================================

export function getRoute() {

    const hash = window.location.hash;

    if (!hash || hash === "#") {
        return "home";
    }

    const route = hash.replace("#/", "").trim();

    if (routes[route]) {
        return route;
    }

    return "home";
}


// ==========================================
// Initialize Router
// ==========================================

export function initRouter(renderRoute) {

    function handleRoute() {

        const currentRoute = getRoute();

        renderRoute(currentRoute);
    }

    window.addEventListener(
        "hashchange",
        handleRoute
    );

    handleRoute();
}


// ==========================================
// Get Available Routes
// ==========================================

export function getRoutes() {

    return { ...routes };
}