/**
 * FPSCounter.js - Frame Rate Display Add-On
 * 
 * Displays the current frames-per-second in the top-right corner
 * with color coding to indicate performance levels:
 * - Green: Good (55+ FPS)
 * - Yellow: Fair (30-54 FPS)
 * - Red: Poor (<30 FPS)
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.fpsCounter = new FPSCounter(this);
 * - UPDATE: this.fpsCounter.update();
 */

export default class FPSCounter {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;
        
        // Create text display in top-right corner
        this.fpsText = scene.add.text(
            scene.scale.width - 10,  // X position (right edge)
            10,                       // Y position (top edge)
            'FPS: 0',                 // Initial text
            {
                fontSize: '16px',
                fill: '#00ff00',      // Green by default
                backgroundColor: '#000000',
                padding: { x: 4, y: 2 }
            }
        )
        .setOrigin(1, 0)              // Anchor to top-right
        .setScrollFactor(0)           // Fixed to camera
        .setDepth(1000);              // Always on top
    }

    /**
     * Update the FPS display with current frame rate
     * Should be called every frame in the scene's update() method
     */
    update() {
        const fps = Math.round(this.scene.game.loop.actualFps);
        this.fpsText.setText(`FPS: ${fps}`);

        // Dynamic color coding based on performance
        if (fps < 30) {
            this.fpsText.setFill('#ff0000');      // Red: Poor performance
        } else if (fps < 55) {
            this.fpsText.setFill('#ffff00');      // Yellow: Fair performance
        } else {
            this.fpsText.setFill('#00ff00');      // Green: Good performance
        }
    }
}
