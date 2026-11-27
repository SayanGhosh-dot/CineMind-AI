const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";

export function getPosterUrl(posterPath) {
    if (!posterPath) {
        return null;
    }

    return `${TMDB_IMAGE_BASE_URL}/w500${posterPath}`;
}

export function getBackdropUrl(backdropPath) {
    if (!backdropPath) {
        return null;
    }

    return `${TMDB_IMAGE_BASE_URL}/w1280${backdropPath}`;
}