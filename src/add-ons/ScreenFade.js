/**
 * ScreenFade.js - Screen Fade Transition Add-On
 * 
 * Provides smooth fade-to-black and fade-from-black transitions
 * using Phaser tweens. Returns promises for async/await support,
 * making it easy to sequence game events.
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.fade = new ScreenFade(this);
 * - USAGE (async): 
 *   await this.fade.fadeOut(800);
 *   // Load new level, teleport player, etc.
 *   await this.fade.fadeIn(800);
 * 
 * Common Use Cases:
 * - Level transitions
 * - Death/respawn sequences
 * - Teleportation effects
 * - Cinematic transitions
 */

export default class ScreenFade {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;
        
        // Create a full-screen black rectangle overlay
        this.overlay = scene.add.rectangle(
            scene.cameras.main.centerX,
            scene.cameras.main.centerY,
            scene.cameras.main.width,
            scene.cameras.main.height,
            0x000000  // Black color
        );
        
        this.overlay.setScrollFactor(0);  // Fixed to camera
        this.overlay.setDepth(100);       // Above everything except UI
        this.overlay.setAlpha(0);         // Start fully transparent
    }

    /**
     * Fade to black
     * @param {number} duration - Fade duration in milliseconds (default: 500)
     * @returns {Promise} Resolves when fade is complete
     */
    fadeOut(duration = 500) {
        return new Promise(resolve => {
            this.scene.tweens.add({
                targets: this.overlay,
                alpha: 1,              // Fade to opaque
                duration: duration,
                onComplete: resolve
            });
        });
    }

    /**
     * Fade from black to transparent
     * @param {number} duration - Fade duration in milliseconds (default: 500)
     * @returns {Promise} Resolves when fade is complete
     */
    fadeIn(duration = 500) {
        return new Promise(resolve => {
            this.scene.tweens.add({
                targets: this.overlay,
                alpha: 0,              // Fade to transparent
                duration: duration,
                onComplete: resolve
            });
        });
    }
}
