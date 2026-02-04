/**
 * main.js - Phaser Game Configuration & Entry Point
 * 
 * This file initializes the Phaser 3 game engine with the necessary
 * configuration settings and loads the initial scene.
 */

import { DemoGame } from './scenes/DemoGame.js';

const config = {
    type: Phaser.AUTO,              // Auto-detect WebGL or Canvas
    title: 'PhaserCast',             // Game title
    description: '',                 // Optional description
    parent: 'game-container',        // DOM element ID to mount the game
    width: 800,                      // Canvas width
    height: 600,                     // Canvas height
    backgroundColor: '#000000',      // Black background
    pixelArt: false,                 // Disable pixel art rendering mode
    scene: [
        DemoGame                     // Initial scene to load
    ],
    scale: {
        mode: Phaser.Scale.FIT,                    // Scale to fit container
        autoCenter: Phaser.Scale.CENTER_BOTH       // Center the canvas
    },
};

// Initialize the Phaser game instance
const game = new Phaser.Game(config);
