// Grid layout for buildings
export function gridLayout(buildings, centerX = 0, centerZ = 0, spacing = 1.5) {
    const cols = Math.ceil(Math.sqrt(buildings.length));
    const startX = centerX - (cols * spacing) / 2;
    const startZ = centerZ - (cols * spacing) / 2;

    const positions = [];

    for (let i = 0; i < buildings.length; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;

        positions.push({
            x: startX + col * spacing,
            z: startZ + row * spacing
        });
    }

    return positions;
}

// Spiral layout for buildings
export function spiralLayout(buildings, centerX = 0, centerZ = 0, spacing = 1.5) {
    const positions = [];
    let x = centerX;
    let z = centerZ;
    let dx = 0;
    let dz = -spacing;
    let segmentLength = 1;
    let segmentPassed = 0;

    for (let i = 0; i < buildings.length; i++) {
        positions.push({ x, z });

        x += dx;
        z += dz;
        segmentPassed++;

        if (segmentPassed === segmentLength) {
            segmentPassed = 0;

            // Turn right
            const temp = dx;
            dx = -dz;
            dz = temp;

            // Increase segment length every other turn
            if (dz === 0) {
                segmentLength++;
            }
        }
    }

    return positions;
}
