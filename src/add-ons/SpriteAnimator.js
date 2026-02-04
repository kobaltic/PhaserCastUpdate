/**
 * SpriteAnimator.js - Sprite Bobbing Animation Add-On
 * 
 * Animates sprites (like pickup items) with a vertical bobbing motion
 * using sine wave calculations. Each sprite can have unique bob speed
 * and amplitude for variety.
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.spriteAnimator = new SpriteAnimator(this);
 * - UPDATE (before raycaster.render): this.spriteAnimator.update(this.sprites);
 * 
 * Sprite Configuration in Level JSON:
 * - bobAmount: Vertical displacement in pixels (e.g., 12)
 * - bobSpeed: Speed multiplier (e.g., 0.05 for slow, 0.1 for fast)
 * - Example: { texture: 'ammo', bobAmount: 12, bobSpeed: 0.05 }
 * 
 * How It Works:
 * - Calculates yOffset for each sprite using sine wave
 * - RaycasterEngine uses yOffset to adjust sprite vertical position
 */

export default class SpriteAnimator {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;
        this.globalTime = 0; // Shared time counter for all animations
    }

    /**
     * Update all sprite animations
     * @param {Array} sprites - Array of sprite objects to animate
     */
    update(sprites) {
        // Increment global time counter (frame-independent timing)
        this.globalTime += 1;

        for (let sprite of sprites) {
            // Only animate sprites with bobAmount configured
            if (sprite.bobAmount && sprite.bobAmount > 0) {
                // Calculate time factor using sprite's unique speed
                const timeFactor = this.globalTime * (sprite.bobSpeed || 0.05);
                
                // Apply sine wave for smooth up/down motion
                sprite.yOffset = Math.sin(timeFactor) * sprite.bobAmount;
            } else {
                // No bobbing for this sprite
                sprite.yOffset = 0;
            }
        }
    }
}
