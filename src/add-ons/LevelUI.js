/**
 * LevelUI.js - Level Title Display Add-On
 * 
 * Displays level names or messages in the center of the screen
 * with fade-in/fade-out transitions. Useful for showing level
 * titles, objectives, or important story text.
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.levelUI = new LevelUI(this);
 * - USAGE (async): await this.levelUI.showTitle('Level 1: The Dungeon', 2000);
 * 
 * Common Use Cases:
 * - Level name introductions
 * - Objective notifications
 * - Story text displays
 * - Achievement unlocks
 * 
 * Dependencies:
 * - Works well with ScreenFade for cinematic level transitions
 */

export default class LevelUI {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;
        
        // Create centered title text (initially invisible)
        this.titleText = scene.add.text(
            scene.cameras.main.centerX,
            scene.cameras.main.centerY - 50,  // Slightly above center
            '',  // Empty initially
            {
                fontFamily: 'Arial',
                fontSize: '32px',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 6,  // Black outline for readability
                align: 'center'
            }
        );
        
        this.titleText.setOrigin(0.5);        // Center the text
        this.titleText.setScrollFactor(0);    // Fixed to camera
        this.titleText.setDepth(101);         // Above ScreenFade overlay
        this.titleText.setAlpha(0);           // Start invisible
    }

    /**
     * Display a title with fade-in, hold, and fade-out
     * @param {string} text - The text to display
     * @param {number} duration - How long to display in milliseconds (default: 2000)
     * @returns {Promise} Resolves when animation is complete
     */
    async showTitle(text, duration = 2000) {
        this.titleText.setText(text);

        // Fade In (500ms)
        this.scene.tweens.add({
            targets: this.titleText,
            alpha: 1,
            duration: 500
        });

        // Hold for specified duration
        await new Promise(resolve => setTimeout(resolve, duration));

        // Fade Out (500ms)
        this.scene.tweens.add({
            targets: this.titleText,
            alpha: 0,
            duration: 500
        });
    }
}
