/**
 * TextureManager.js - Centralized Texture Registry
 * 
 * Single source of truth for all game texture file paths.
 * Prevents hardcoding paths throughout the codebase and makes
 * asset management easier.
 * 
 * Integration Points in DemoGame:
 * - PRELOAD: this.textureManager = new TextureManager(this);
 * 
 * Used By:
 * - LevelLoader: Looks up texture paths when loading levels
 * - Any system that needs to dynamically load textures
 * 
 * How to Add New Textures:
 * 1. Add key-path pair to registry
 * 2. Reference by key in level JSON or code
 * 3. LevelLoader will automatically load it
 * 
 * Benefits:
 * - Central place to update asset paths
 * - Easy to see all game assets at a glance
 * - Prevents typos in file paths
 * - Makes refactoring asset structure easier
 */

export default class TextureManager {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;

        // Master texture registry - maps texture keys to file paths
        this.registry = {
            // Wall textures
            'red_brick': 'assets/img/redbrick.png',
            'blue_stone': 'assets/img/bluestone.png',
            'exit_tex': 'assets/img/bluestone.png',

            // Door textures
            'slidingDoor': 'assets/img/door11_1.png',

            // Sprite textures
            'barrel': 'assets/img/barrel.png',
            'ammo': 'assets/img/ammoa0.png',

            // Floor/Ceiling textures
            'floor_tex': 'assets/img/floor7_1.png',
            'ceil_tex': 'assets/img/ceil1_1.png',

            // UI/Weapon textures
            'gun': 'assets/img/gun01.png',
            'arrow_ui': 'assets/img/arrowRight.png',

            // Add animated texture frames here:
            'bfall1': 'assets/img/bfall1.png',
            'bfall2': 'assets/img/bfall2.png',
            'bfall3': 'assets/img/bfall3.png',
            'bfall4': 'assets/img/bfall4.png'
            // etc.
        };
    }

    /**
     * Get the file path for a texture key
     * @param {string} key - The texture key
     * @returns {string|null} File path, or null if not found
     */
    getFilePath(key) {
        return this.registry[key] || null;
    }
}
