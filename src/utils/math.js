// Calculate building height from file size (log scale)
export function calculateHeight(sizeBytes, scale = 2.5) {
    const MIN_HEIGHT = 0.5;
    const MAX_HEIGHT = 50;
    return Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.log10(sizeBytes + 1) * scale));
}

// Calculate distance between two 3D points
export function distance(p1, p2) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// Clamp value between min and max
export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
