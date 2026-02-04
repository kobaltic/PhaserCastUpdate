/**
 * HeadBob.js - Camera/Weapon Bobbing Effect Add-On
 * 
 * Creates a realistic head bobbing motion when the player moves,
 * simulating natural walking movement. Returns a vertical offset
 * that can be applied to the camera view and weapon sprite.
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.headbob = new HeadBob(this);
 * - UPDATE: const bobOffset = this.headbob.update(this.isMoving);
 * - USAGE: Pass bobOffset to raycaster.render() and weapon.update()
 */

export default class HeadBob {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;
        this.timer = 0;              // Increments while moving to track cycle
        this.intensity = 4;          // Vertical displacement in pixels
        this.speed = 0.15;           // Speed of the bobbing cycle
        this.currentOffset = 0;      // Current vertical offset
    }

    /**
     * Update the head bob effect
     * @param {boolean} isMoving - Whether the player is currently moving
     * @returns {number} Vertical offset in pixels (positive = down, negative = up)
     */
    update(isMoving) {
        if (isMoving) {
            // Increment timer and calculate sine wave for smooth bobbing
            this.timer += this.speed;
            this.currentOffset = Math.sin(this.timer) * this.intensity;
        } else {
            // Smoothly decay to zero when standing still
            this.currentOffset *= 0.8;
            
            // Reset completely when offset is negligible
            if (Math.abs(this.currentOffset) < 0.1) {
                this.currentOffset = 0;
                this.timer = 0;
            }
        }
        
        return this.currentOffset;
    }
}
