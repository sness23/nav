import * as BABYLON from '@babylonjs/core';

// File type to color mapping
export const TYPE_COLORS = {
    code: new BABYLON.Color3(0.3, 0.5, 0.9),     // cool blue
    docs: new BABYLON.Color3(0.2, 0.7, 0.7),     // teal
    archive: new BABYLON.Color3(1.0, 0.7, 0.2),  // amber
    media: new BABYLON.Color3(0.6, 0.3, 0.8),    // violet
    binary: new BABYLON.Color3(0.5, 0.5, 0.5),   // gray
    system: new BABYLON.Color3(0.3, 0.3, 0.3),   // dark gray
    folder: new BABYLON.Color3(0.4, 0.6, 0.4)    // green
};

// Get color for file type
export function getColorForType(type) {
    return TYPE_COLORS[type] || TYPE_COLORS.binary;
}

// Calculate heat emissive based on recency
export function calculateHeatEmissive(mtimeMs) {
    const ageMs = Date.now() - mtimeMs;
    const oneHour = 3600000;
    if (ageMs < oneHour) {
        const intensity = 1 - (ageMs / oneHour);
        return new BABYLON.Color3(1, 0.5, 0).scale(intensity * 0.3);
    }
    return BABYLON.Color3.Black();
}
