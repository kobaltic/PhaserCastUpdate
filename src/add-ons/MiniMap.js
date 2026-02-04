/**
 * MiniMap.js - 2D Overhead Map Display Add-On
 * 
 * Displays a top-down view of the map in the corner of the screen with:
 * - Wall layout
 * - Player position and direction
 * - Ray-traced field of view cone
 * - Sprite positions
 * 
 * Integration Points in DemoGame (MULTI-STEP):
 * 
 * 1. CONSTRUCTOR (after map is created):
 *    this.minimap = new MiniMap(this, {
 *        map: this.map,
 *        player: this.player,
 *        x: 20, y: 20,
 *        blockSize: 10
 *    });
 *    this.minimap.setVisible(false);  // Start hidden
 * 
 * 2. CREATE (setup keyboard):
 *    this.keys = this.input.keyboard.addKeys({
 *        M: Phaser.Input.Keyboard.KeyCodes.M
 *    });
 * 
 * 3. UPDATE (every frame):
 *    this.minimap.update();
 * 
 * 4. UPDATE (toggle visibility):
 *    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) {
 *        this.showMap = !this.showMap;
 *        this.minimap.setVisible(this.showMap);
 *    }
 * 
 * 5. LEVEL LOADER (when new level loads):
 *    this.minimap.map = this.scene.map;  // Update map reference
 * 
 * Features:
 * - Real-time map updates
 * - FOV cone shows player view direction
 * - Sprites appear as blue dots
 * - Walls are white blocks
 * - Semi-transparent background
 */

export default class MiniMap {
    /**
     * @param {Phaser.Scene} scene - Reference to the parent scene
     * @param {Object} config - Configuration object
     * @param {Array} config.map - 2D array representing the level
     * @param {Object} config.player - Player object with x, y, angle
     * @param {number} config.x - X position on screen (default: 10)
     * @param {number} config.y - Y position on screen (default: 10)
     * @param {number} config.blockSize - Size of each map tile in pixels (default: 10)
     * @param {number} config.wallSize - World space tile size (default: 64)
     */
    constructor(scene, config) {
        this.scene = scene;
        this.map = config.map;
        this.player = config.player;
        this.x = config.x || 10;
        this.y = config.y || 10;
        this.blockSize = config.blockSize || 10;
        this.wallSize = config.wallSize || 64;

        // Create Phaser graphics object for drawing
        this.graphics = scene.add.graphics();
        this.graphics.setDepth(9999);       // Always on top
        this.graphics.setScrollFactor(0);   // Fixed to camera
        this.graphics.setAlpha(1);          // Fully opaque
    }

    /**
     * Show or hide the minimap
     * @param {boolean} value - True to show, false to hide
     */
    setVisible(value) {
        this.graphics.setVisible(value);
        if (!value) {
            this.graphics.clear(); // Clear when hidden
        }
    }

    /**
     * Update the minimap display
     * Should be called every frame in the scene's update() method
     */
    update() {
        // Safety check: ensure map is loaded and has data
        if (!this.map || !this.player || !this.map.length || !this.map[0]) return;

        // Clear previous frame
        this.graphics.clear();

        const bSize = this.blockSize || 10;
        const wSize = this.wallSize || 64;
        const mapWidth = this.map[0].length * bSize;
        const mapHeight = this.map.length * bSize;

        // === 1. Draw Background ===
        this.graphics.fillStyle(0x000000, 0.75);  // Semi-transparent black
        this.graphics.fillRect(
            Math.floor(this.x),
            Math.floor(this.y),
            Math.floor(mapWidth),
            Math.floor(mapHeight)
        );

        // === 2. Draw Walls ===
        this.graphics.fillStyle(0xffffff, 0.8);  // White with slight transparency
        for (let row = 0; row < this.map.length; row++) {
            for (let col = 0; col < this.map[row].length; col++) {
                if (this.map[row][col] > 0) {
                    this.graphics.fillRect(
                        Math.floor(this.x + (col * bSize)),
                        Math.floor(this.y + (row * bSize)),
                        Math.floor(bSize),
                        Math.floor(bSize)
                    );
                }
            }
        }

        // === 3. Calculate Player Position on Minimap ===
        const pX = this.x + (this.player.x / wSize) * bSize;
        const pY = this.y + (this.player.y / wSize) * bSize;
        const playerRad = this.player.angle * (Math.PI / 180);
        const fovRad = (66 * Math.PI) / 180;  // 66-degree field of view

        // === 4. Ray-Trace Vision Cone ===
        const points = [{ x: pX, y: pY }];  // Start at player position
        const rayCount = 20;                // Number of rays for smooth cone
        const maxViewDist = bSize * 4;     // Max view distance on minimap

        for (let i = 0; i <= rayCount; i++) {
            // Calculate angle for this ray within the FOV cone
            const angle = playerRad + (fovRad / 2) - (fovRad * (i / rayCount));

            // Cast ray until hitting a wall or reaching max distance
            let rayDist = 0;
            let hit = false;

            while (rayDist < maxViewDist && !hit) {
                rayDist += 1;
                const checkX = this.player.x + Math.cos(angle) * (rayDist * (wSize / bSize));
                const checkY = this.player.y - Math.sin(angle) * (rayDist * (wSize / bSize));

                const mX = Math.floor(checkX / wSize);
                const mY = Math.floor(checkY / wSize);

                // Check if ray hit a wall or went out of bounds
                if (mY >= 0 && mY < this.map.length && mX >= 0 && mX < this.map[0].length) {
                    if (this.map[mY][mX] > 0) hit = true;
                } else {
                    hit = true;  // Out of bounds
                }
            }

            // Add endpoint of this ray to the polygon
            points.push({
                x: pX + Math.cos(angle) * rayDist,
                y: pY - Math.sin(angle) * rayDist
            });
        }

        // === 5. Draw Vision Cone Polygon ===
        this.graphics.fillStyle(0xff0000, 0.3);  // Red with transparency
        this.graphics.beginPath();
        this.graphics.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            this.graphics.lineTo(points[i].x, points[i].y);
        }
        this.graphics.closePath();
        this.graphics.fill();

        // === 6. Draw Player Dot ===
        this.graphics.fillStyle(0xff0000, 1);  // Solid red
        this.graphics.fillCircle(
            Math.floor(pX),
            Math.floor(pY),
            Math.floor(bSize / 3)
        );

        // === 7. Draw Sprites (optional) ===
        if (this.scene.sprites) {
            this.graphics.fillStyle(0x0000ff, 1);  // Blue for sprites
            this.scene.sprites.forEach(sprite => {
                const sX = this.x + (sprite.x / wSize) * bSize;
                const sY = this.y + (sprite.y / wSize) * bSize;

                this.graphics.fillRect(
                    Math.floor(sX - 2),
                    Math.floor(sY - 2),
                    4, 4
                );
            });
        }
    }
}
