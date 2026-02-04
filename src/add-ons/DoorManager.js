/**
 * DoorManager.js - Interactive Door System Add-On
 * 
 * Manages sliding doors that can be opened/closed by player interaction.
 * Tracks door states per map position and animates door opening/closing.
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.doorManager = new DoorManager(this);
 * - UPDATE: this.doorManager.update();
 * - INTERACTION: this.doorManager.toggleDoor(mapX, mapY);
 * - COLLISION: const offset = this.doorManager.getOffset(mapX, mapY);
 * 
 * Level Configuration (JSON):
 * "doorLookup": {
 *   "5": {
 *     "texture": "slidingDoor",
 *     "jambTexture": "red_brick",
 *     "speed": 0.02,
 *     "direction": "down"
 *   }
 * }
 * 
 * How It Works:
 * - Doors are tracked by map coordinates (e.g., "3,4")
 * - Offset ranges from 0 (closed) to 1 (fully open)
 * - RaycasterEngine uses offset to render door position
 * - Collision detection uses offset to determine walkability
 */

export default class DoorManager {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;
        this.doors = {};       // Active door states by coordinate (e.g., "3,4")
        this.doorConfigs = {}; // Door configurations from level JSON
    }

    /**
     * Load door configurations from level JSON
     * Called by LevelLoader when a new level loads
     * @param {Object} doorLookup - Door configurations keyed by tile ID
     */
    syncWithLevel(doorLookup) {
        this.doorConfigs = doorLookup;

        // Update the raycaster's door ID list
        if (this.scene.raycaster) {
            this.scene.raycaster.doorIds = Object.keys(doorLookup).map(Number);
        }
    }

    /**
     * Get the door jamb (frame) texture for a given tile ID
     * @param {number} tileID - The door tile ID
     * @returns {string|null} Texture key for the door frame, or null
     */
    getJambTexture(tileID) {
        return this.doorConfigs[tileID]?.jambTexture || null;
    }

    /**
     * Toggle a door's state (open ↔ close)
     * @param {number} mapX - X coordinate in the map grid
     * @param {number} mapY - Y coordinate in the map grid
     * @returns {boolean} True if opening, false if closing
     */
    toggleDoor(mapX, mapY) {
        const key = `${mapX},${mapY}`;
        const tileID = this.scene.map[mapY][mapX];
        const config = this.doorConfigs[tileID] || { speed: 0.02, direction: 'right' };

        if (!this.doors[key]) {
            // First interaction: create door and start opening
            this.doors[key] = {
                offset: 0,
                state: 'opening',
                speed: config.speed,
                direction: config.direction
            };
            return true; // Opening
        } else {
            // Toggle existing door state
            const d = this.doors[key];
            const wasOpen = (d.state === 'open' || d.state === 'opening');
            d.state = wasOpen ? 'closing' : 'opening';
            return !wasOpen; // Return true if now opening
        }
    }

    /**
     * Get the current open offset for a door
     * @param {number} mapX - X coordinate in the map grid
     * @param {number} mapY - Y coordinate in the map grid
     * @returns {number} Offset from 0 (closed) to 1 (fully open)
     */
    getOffset(mapX, mapY) {
        return this.doors[`${mapX},${mapY}`]?.offset || 0;
    }

    /**
     * Update all active doors
     * Should be called every frame in the scene's update() method
     */
    update() {
        for (let key in this.doors) {
            const d = this.doors[key];
            
            if (d.state === 'opening') {
                // Animate door opening
                d.offset = Math.min(1, d.offset + (d.speed || 0.02));
                if (d.offset === 1) d.state = 'open';
            } else if (d.state === 'closing') {
                // Animate door closing
                d.offset = Math.max(0, d.offset - (d.speed || 0.02));
                if (d.offset === 0) d.state = 'closed';
            }
        }
    }
}
