/**
 * TextureAnimator.js - Animated Wall/Floor Texture Add-On
 * 
 * Enables texture animation by cycling through multiple frames,
 * perfect for water, fire, lava, pulsing lights, etc.
 * 
 * Integration Points in DemoGame:
 * - CONSTRUCTOR: this.textureAnimator = new TextureAnimator(this);
 * - UPDATE: this.textureAnimator.update();
 * 
 * Level Configuration (JSON):
 * "animationLookup": {
 *   "15": {
 *     "frames": ["water1", "water2", "water3", "water4"],
 *     "speed": 150
 *   }
 * }
 * 
 * TextureManager Setup:
 * Add all animation frames to TextureManager.registry:
 * 'water1': 'assets/img/water_frame1.png',
 * 'water2': 'assets/img/water_frame2.png',
 * etc.
 * 
 * How It Works:
 * - Cycles through texture keys at specified speed
 * - Updates raycaster.textureKeys[tileId] each frame
 * - RaycasterEngine automatically picks up the new texture
 * 
 * Performance Notes:
 * - Keep frame counts low (3-5 frames ideal)
 * - Avoid animating too many tiles simultaneously
 * - Faster speeds (50-100ms) use more CPU than slower (200-300ms)
 */

export default class TextureAnimator {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     */
    constructor(scene) {
        this.scene = scene;
        this.animations = {};      // Animation configs by tile ID
        this.currentFrames = {};   // Current frame index for each tile
        this.frameTimes = {};      // Last frame change time for each tile
    }

    /**
     * Register an animated texture manually
     * @param {number} tileId - The map tile ID that should be animated
     * @param {Array<string>} frames - Array of texture keys to cycle through
     * @param {number} speed - Milliseconds per frame (default: 200)
     * 
     * Example:
     * this.textureAnimator.register(15, ['water1', 'water2', 'water3'], 200);
     */
    register(tileId, frames, speed = 200) {
        this.animations[tileId] = {
            frames: frames,
            speed: speed,
            frameCount: frames.length
        };
        this.currentFrames[tileId] = 0;
        this.frameTimes[tileId] = this.scene.time.now;

        // Set initial frame in raycaster
        this.scene.raycaster.textureKeys[tileId] = frames[0];
    }

    /**
     * Register multiple animations from level JSON
     * Called automatically by LevelLoader
     * @param {Object} animationLookup - Animation configs from level JSON
     * 
     * Example JSON:
     * "animationLookup": {
     *   "15": {
     *     "frames": ["water1", "water2", "water3"],
     *     "speed": 200
     *   }
     * }
     */
    registerFromJSON(animationLookup) {
        for (let tileId in animationLookup) {
            const config = animationLookup[tileId];
            this.register(Number(tileId), config.frames, config.speed);
        }
    }

    /**
     * Update all active animations
     * Should be called every frame in the scene's update() method
     * @param {number} deltaTime - Not used, but kept for compatibility
     */
    update(deltaTime) {
        const currentTime = this.scene.time.now;

        for (let tileId in this.animations) {
            const anim = this.animations[tileId];

            // Check if enough time has passed to advance the frame
            if (currentTime - this.frameTimes[tileId] >= anim.speed) {
                // Advance to next frame (wraps around to 0 after last frame)
                this.currentFrames[tileId] = (this.currentFrames[tileId] + 1) % anim.frameCount;
                this.frameTimes[tileId] = currentTime;

                // Update the raycaster's texture reference
                const currentFrame = anim.frames[this.currentFrames[tileId]];
                this.scene.raycaster.textureKeys[tileId] = currentFrame;
            }
        }
    }

    /**
     * Get the current frame texture key for a given tile
     * @param {number} tileId - The tile ID to query
     * @returns {string|null} Current texture key, or null if not animated
     */
    getCurrentFrame(tileId) {
        if (!this.animations[tileId]) return null;
        const anim = this.animations[tileId];
        const frameIndex = this.currentFrames[tileId];
        return anim.frames[frameIndex];
    }

    /**
     * Check if a tile ID has an animation registered
     * @param {number} tileId - The tile ID to check
     * @returns {boolean} True if animated
     */
    isAnimated(tileId) {
        return this.animations[tileId] !== undefined;
    }

    /**
     * Remove an animation
     * @param {number} tileId - The tile ID to stop animating
     */
    unregister(tileId) {
        delete this.animations[tileId];
        delete this.currentFrames[tileId];
        delete this.frameTimes[tileId];
    }

    /**
     * Clear all animations (useful when changing levels)
     */
    clearAll() {
        this.animations = {};
        this.currentFrames = {};
        this.frameTimes = {};
    }
}