/**
 * SoundManager.js - Audio Management Add-On
 * 
 * Centralized sound management system with support for:
 * - Sound registry for easy path management
 * - Spatial audio with distance-based volume falloff
 * - Simple playback for UI sounds and music
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.soundManager = new SoundManager(this);
 * - PRELOAD: this.soundManager.preload(['door_open', 'door_close']);
 * - USAGE: this.soundManager.play('pickup');
 * - SPATIAL: this.soundManager.playSpatial('door_open', distance);
 * 
 * How to Add New Sounds:
 * 1. Add to registry in constructor
 * 2. Call preload() with the key in DemoGame preload()
 * 3. Use play() or playSpatial() to trigger
 */

export default class SoundManager {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;

        // Master sound registry - add all game sounds here
        this.registry = {
            'door_open': 'assets/audio/open-sliding-door.wav',
            'door_close': 'assets/audio/hydraulic_close.mp3',
            'step_stone': 'assets/audio/footstep_stone.mp3',
            'pickup': 'assets/audio/item_pickup.mp3',
            'gunshot': 'assets/audio/pistol_fire.mp3'
        };
    }

    /**
     * Queue sounds for loading during preload phase
     * Call this in your scene's preload() method
     * @param {Array<string>} keys - Array of sound keys to load
     */
    preload(keys) {
        keys.forEach(key => {
            if (this.registry[key]) {
                // Only load if not already cached
                // Note: Check sound cache, not texture cache
                if (!this.scene.cache.audio.exists(key)) {
                    this.scene.load.audio(key, this.registry[key]);
                }
            } else {
                console.warn(`SoundManager: Key "${key}" not found in registry.`);
            }
        });
    }

    /**
     * Play a sound with distance-based volume falloff (3D audio effect)
     * @param {string} key - Sound key from registry
     * @param {number} distance - Distance from player in pixels
     * @param {number} maxDist - Maximum audible distance (default: 600)
     * @param {number} volume - Base volume multiplier (default: 1.0)
     */
    playSpatial(key, distance, maxDist = 600, volume = 1.0) {
        // Check if sound is loaded
        if (!this.scene.cache.audio.exists(key)) return;

        // Calculate volume falloff based on inverse distance
        const dropOff = Math.max(0, 1 - (distance / maxDist));
        const finalVolume = volume * dropOff;

        // Only play if loud enough to hear
        if (finalVolume > 0.02) {
            this.scene.sound.play(key, { volume: finalVolume });
        }
    }

    /**
     * Play a sound at full volume (for UI, pickups, etc.)
     * @param {string} key - Sound key from registry
     * @param {number} volume - Volume level 0.0 to 1.0 (default: 1.0)
     */
    play(key, volume = 1.0) {
        if (this.scene.cache.audio.exists(key)) {
            this.scene.sound.play(key, { volume });
        }
    }
}
