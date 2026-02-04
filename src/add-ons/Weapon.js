/**
 * Weapon.js - First-Person Weapon Display Add-On
 * 
 * Displays a weapon sprite at the bottom-center of the screen,
 * synchronized with head bob and movement sway for realistic FPS feel.
 * 
 * Integration Points in DemoGame:
 * - PRELOAD: Weapon texture must be loaded (e.g., 'gun')
 * - CREATE (after levelLoader callback): this.weapon = new Weapon(this, 'gun');
 * - UPDATE: this.weapon.update(bobOffset, this.isMoving);
 * 
 * Dependencies:
 * - Requires HeadBob add-on for bobOffset and timer access
 */

export default class Weapon {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     * @param {string} textureKey - Phaser texture key for the weapon sprite
     */
    constructor(scene, textureKey) {
        this.scene = scene;
        
        // Create weapon sprite positioned at bottom-center
        this.sprite = scene.add.image(
            scene.cameras.main.centerX,
            scene.cameras.main.height,
            textureKey
        );
        
        this.sprite.setOrigin(0.5, 2.4);   // Anchor below canvas for proper positioning
        this.sprite.setScale(2);            // Scale up for visibility
        this.sprite.setDepth(10);           // Render above raycaster view
    }

    /**
     * Update weapon position with bobbing and sway effects
     * @param {number} bobOffset - Vertical offset from HeadBob (in pixels)
     * @param {boolean} isMoving - Whether the player is currently moving
     */
    update(bobOffset, isMoving) {
        // Calculate horizontal sway (uses HeadBob timer for sync)
        // Sway is at half speed of vertical bob for subtle effect
        const swayX = isMoving ? Math.cos(this.scene.headbob.timer * 0.5) * 15 : 0;

        // Update weapon position with bob and sway
        this.sprite.x = this.scene.cameras.main.centerX + swayX;
        this.sprite.y = this.scene.cameras.main.height + (bobOffset * 2); // 2x multiplier for emphasis
    }
}
