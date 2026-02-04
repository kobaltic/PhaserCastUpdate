/**
 * Fog.js - Distance-Based Fog Effect Add-On
 * 
 * Provides atmospheric depth by applying a fog overlay that increases
 * with distance. Useful for creating mood and limiting visibility.
 * 
 * Usage in DemoGame:
 * - Constructor: this.fog = new Fog('#000000', 700);
 * - Apply in raycaster rendering (usually in RaycasterEngine)
 */

export default class Fog {
    /**
     * @param {string} color - Hex color of the fog (e.g., '#000000' for black)
     * @param {number} maxDist - Distance at which fog becomes completely opaque
     */
    constructor(color = '#000000', maxDist = 600) {
        this.color = color;
        this.maxDist = maxDist;
    }

    /**
     * Calculate fog opacity based on distance
     * @param {number} dist - Distance from viewer
     * @returns {number} Alpha value between 0 (clear) and 1 (solid fog)
     */
    getAlpha(dist) {
        const alpha = dist / this.maxDist;
        return Math.min(Math.max(alpha, 0), 1); // Clamp between 0 and 1
    }

    /**
     * Apply fog effect to a specific column on the canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     * @param {number} x - X position to draw
     * @param {number} y - Y position to draw
     * @param {number} width - Width of the fog rectangle
     * @param {number} height - Height of the fog rectangle
     * @param {number} dist - Distance from viewer (affects opacity)
     */
    apply(ctx, x, y, width, height, dist) {
        const alpha = this.getAlpha(dist);
        if (alpha <= 0) return; // Skip if fog is transparent

        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(x, y, width, height);
        ctx.globalAlpha = 1.0; // Reset alpha
    }
}
