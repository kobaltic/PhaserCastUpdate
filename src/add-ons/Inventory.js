/**
 * Inventory.js - Item Collection System Add-On
 * 
 * Manages player inventory by detecting collisions with pickup items,
 * removing them from the world, and tracking collected items.
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.inventory = new Inventory(this);
 * - UPDATE (before raycaster.render): 
 *   this.inventory.checkCollisions(this.player.x, this.player.y, this.sprites);
 * 
 * Item Configuration in Level JSON:
 * - Sprites must have isPickup: true to be collectable
 * - Example: { texture: 'ammo', isPickup: true, radius: 25 }
 * 
 * Events Emitted:
 * - 'itemPickedUp' with texture key when item is collected
 */



export default class Inventory {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;
        this.items = []; // Array of collected item texture keys
    }

    /**
     * Check for collisions between player and pickup items
     * @param {number} px - Player X position
     * @param {number} py - Player Y position
     * @param {Array} sprites - Array of sprite objects in the world
     */
    checkCollisions(px, py, sprites) {
        const playerRadius = 25; // Player collision radius in pixels

        // Loop backwards to safely remove items during iteration
        for (let i = sprites.length - 1; i >= 0; i--) {
            const s = sprites[i];

            // Skip non-pickup sprites (decorative objects like barrels)
            if (!s.isPickup) continue;

            // Calculate distance between player and sprite
            const dx = px - s.x;
            const dy = py - s.y;
            const distSq = dx * dx + dy * dy; // Use squared distance for performance

            // Combined collision radius
            const minDist = playerRadius + (s.radius || 20);

            // Check if collision occurred
            if (distSq < minDist * minDist) {
                this.collect(s, i, sprites);
            }
        }
    }

    /**
     * Collect an item and add it to inventory
     * @param {Object} item - The sprite object being collected
     * @param {number} index - Index of the item in the sprites array
     * @param {Array} sprites - Reference to the sprites array
     */
    collect(item, index, sprites) {

        this.scene.notifications.showMessage(`PICKED UP: ${item.texture}`);

        // Add to inventory
        this.items.push(item.texture);

        // Remove from world so it stops rendering
        sprites.splice(index, 1);

        // Emit event for other systems (e.g., sound, UI updates)
        this.scene.events.emit('itemPickedUp', item.texture);
    }

    /**
     * Check if player has a specific item
     * @param {string} textureKey - The texture key to check for
     * @returns {boolean} True if item is in inventory
     */
    has(textureKey) {
        return this.items.includes(textureKey);
    }
}
