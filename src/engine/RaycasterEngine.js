/**
 * RaycasterEngine.js - 3D Raycasting Renderer
 * 
 * Core rendering engine that creates a 3D first-person view using raycasting.
 * Uses DDA (Digital Differential Analysis) algorithm for fast wall detection
 * and renders to an off-screen canvas which is displayed in Phaser as a texture.
 * 
 * Integration in DemoGame:
 * - CREATE: this.raycaster = new RaycasterEngine(this, config);
 * - UPDATE: this.raycaster.render(this.player, this.map, this.sprites, bobOffset);
 * 
 * Configuration Object:
 * {
 *   x: 0,                    // Display X position
 *   y: 0,                    // Display Y position
 *   width: 320,              // Internal render width (low-res for retro feel)
 *   height: 200,             // Internal render height
 *   displayScale: 2,         // Scale up for screen (320x200 -> 640x400)
 *   displayX: -0.12,         // Origin offset X for positioning
 *   displayY: 0.0,           // Origin offset Y for positioning
 *   doorIds: [],             // Array of tile IDs that are doors
 *   emissiveTiles: [90]      // Tiles that emit light (no shading)
 * }
 * 
 * Features:
 * - DDA raycasting algorithm for walls
 * - Textured walls with lighting/shading
 * - Textured floors and ceilings
 * - Sprite rendering with depth sorting
 * - Door support (sliding doors with animations)
 * - Distance-based shading
 * - Emissive tiles (no shading applied)
 * 
 * Technical Details:
 * - Uses HTML5 Canvas for off-screen rendering
 * - Pixel buffer for floor/ceiling (optimized)
 * - Column-based rendering for walls
 * - Z-buffer for sprite depth sorting
 * - Texture mapping from Phaser texture cache
 * 
 * Performance Tips:
 * - Lower width/height = better performance
 * - Fewer sprites = better performance
 * - Simpler textures = better performance
 * - Reduce number of animated tiles
 */

export default class RaycasterEngine {
    /**
     * Initialize the raycasting engine
     * @param {Phaser.Scene} scene - Reference to the parent scene
     * @param {Object} config - Configuration object (see file header for details)
     */
    constructor(scene, config) {
        this.scene = scene;
        this.width = config.width || 320;
        this.height = config.height || 200;
        this.wallSize = 64;  // World space size of each map tile
        this.textureKeys = config.textures || [];

        // === Setup Off-Screen Canvas ===
        // We render to this canvas, then Phaser displays it as a texture
        this.canvas = document.createElement('canvas');
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.ctx = this.canvas.getContext('2d');

        // === Setup Phaser Display ===
        // Create a Phaser texture from our canvas and display it
        this.scene.textures.addCanvas('raycaster_buffer', this.canvas);

        this.display = this.scene.add.image(config.x || 0, config.y || 0, 'raycaster_buffer').setOrigin(0);
        this.display.setScale(config.displayScale || 1);
        this.display.setDepth(0);  // Keep it behind add-ons
        this.display.setOrigin(config.displayX || -0.12, config.displayY || 0);  // Fine-tune positioning

        // === Math Helpers ===
        this.fov = (66 * Math.PI) / 180;  // 66-degree field of view
        this.distToProjPlane = (this.width / 2) / Math.tan(this.fov / 2);

        // === Pixel Buffer for Floor/Ceiling ===
        // Using pixel buffer is much faster than drawing individual rectangles
        this.imageBuffer = this.ctx.createImageData(this.width, this.height);
        this.pixels = new Uint32Array(this.imageBuffer.data.buffer);

        // === Texture Data ===
        this.floorTexture = this.getTextureData(config.floorTexture || 'floor');
        this.ceilingTexture = this.getTextureData(config.ceilingTexture || 'ceiling');

        // === Special Tiles ===
        this.emissiveTiles = config.emissiveTiles || [];  // Tiles that don't get shaded (like lights)
        this.doorIds = config.doorIds || [];              // Tiles that are interactive doors
    }

    /**
     * Cast a ray from player position at given angle using DDA algorithm
     * @param {number} playerX - Player X position in world space
     * @param {number} playerY - Player Y position in world space  
     * @param {number} rayAngle - Angle of the ray in radians
     * @param {Array} map - 2D map array
     * @returns {Object|null} Ray hit information or null if no hit
     */
    castRay(playerX, playerY, rayAngle, map) {
        const wallSize = this.wallSize;

        // Convert world coordinates to map grid coordinates
        let rayX = playerX / wallSize;
        let rayY = playerY / wallSize;

        // Calculate ray direction (avoid division by zero)
        const rayDirX = Math.cos(rayAngle) || 1e-10;
        const rayDirY = -Math.sin(rayAngle) || 1e-10;

        // Current map position
        let mapX = Math.floor(rayX);
        let mapY = Math.floor(rayY);

        // Distance to next grid line
        const deltaDistX = Math.abs(1 / rayDirX);
        const deltaDistY = Math.abs(1 / rayDirY);

        // === DDA Algorithm Setup ===
        // Calculate step direction and initial side distances
        let stepX, stepY, sideDistX, sideDistY;
        if (rayDirX < 0) {
            stepX = -1;
            sideDistX = (rayX - mapX) * deltaDistX;
        } else {
            stepX = 1;
            sideDistX = (mapX + 1.0 - rayX) * deltaDistX;
        }

        if (rayDirY < 0) {
            stepY = -1;
            sideDistY = (rayY - mapY) * deltaDistY;
        } else {
            stepY = 1;
            sideDistY = (mapY + 1.0 - rayY) * deltaDistY;
        }

        let hit = false;
        let side = 0;  // 0 = X-side, 1 = Y-side
        let passThroughDoor = null;  // For rendering doors behind doors

        // === DDA Main Loop ===
        // Step through map until we hit a wall
        while (!hit) {
            // Jump to next grid line (whichever is closer)
            if (sideDistX < sideDistY) {
                sideDistX += deltaDistX;
                mapX += stepX;
                side = 0;
            } else {
                sideDistY += deltaDistY;
                mapY += stepY;
                side = 1;
            }

            // Boundary safety check
            if (mapY < 0 || mapY >= map.length || mapX < 0 || mapX >= map[0].length) return null;

            const tile = Number(map[mapY][mapX]);

            // === DOOR LOGIC ===
            if (this.doorIds.includes(tile)) {
                const doorOffset = this.scene.doorManager.getOffset(mapX, mapY);
                const doorConfig = this.scene.doorManager.doorConfigs[tile];
                const dir = doorConfig?.direction || 'right';

                // Calculate distance to the center of the door tile
                const midDist = (side === 0) ? (sideDistX - deltaDistX / 2) : (sideDistY - deltaDistY / 2);
                const wallHit = (side === 0) ? (rayY + midDist * rayDirY) : (rayX + midDist * rayDirX);

                // 1. JAMB CHECK (Fixes the "sliding" texture on frame edges)
                // If the ray hits the side of the door opening rather than the door panel itself
                if ((side === 0 && Math.floor(wallHit) !== mapY) || (side === 1 && Math.floor(wallHit) !== mapX)) {
                    let jambDist = (side === 0) ? sideDistY : sideDistX;
                    let jambHit = (side === 0) ? (rayX + jambDist * rayDirX) : (rayY + jambDist * rayDirY);
                    let jambTexX = jambHit - Math.floor(jambHit);

                    // Keep the jamb texture pinned to the grid
                    if (side === 1 && rayDirX > 0) jambTexX = 1.0 - jambTexX;
                    if (side === 0 && rayDirY < 0) jambTexX = 1.0 - jambTexX;

                    return {
                        dist: jambDist * wallSize,
                        tile,
                        side: (side === 0 ? 1 : 0),
                        texX: jambTexX,
                        isJamb: true,
                        mapX,
                        mapY
                    };
                }

                // 2. PANEL CHECK (Is the ray hitting the sliding door?)
                let texX = wallHit - Math.floor(wallHit);
                if (side === 0 && rayDirX > 0) texX = 1.0 - texX;
                if (side === 1 && rayDirY < 0) texX = 1.0 - texX;

                if (dir === 'up' || dir === 'down') {
                    // Vertical doors: ray always "hits" the panel plane, 
                    // the visual gap is handled by the renderer's cropping.
                    if (doorOffset < 1.0 && !passThroughDoor) {
                        passThroughDoor = {
                            dist: midDist * wallSize,
                            tile,
                            texX,
                            side,
                            vOffset: doorOffset,
                            dir,
                            mapX,
                            mapY
                        };
                    }
                } else {
                    // Horizontal doors: calculate if ray hits the moving panel or the gap
                    let hitPanel = (dir === 'right' && texX > doorOffset) ||
                        (dir === 'left' && texX < (1.0 - doorOffset));

                    if (hitPanel) {
                        return {
                            dist: midDist * wallSize,
                            tile,
                            side,
                            texX,
                            isJamb: false,
                            mapX,
                            mapY
                        };
                    }
                }
            }
            // --- WALL LOGIC ---
            else if (tile !== 0) {
                hit = true;
            }
        }

        // Final wall hit calculation
        const dist = (side === 0) ? (sideDistX - deltaDistX) : (sideDistY - deltaDistY);
        let wallHitPos = (side === 0) ? (rayY + dist * rayDirY) : (rayX + dist * rayDirX);

        let texX = wallHitPos - Math.floor(wallHitPos);

        // Final Orientation Fix for standard walls
        if (side === 0 && rayDirX > 0) texX = 1.0 - texX;
        if (side === 1 && rayDirY < 0) texX = 1.0 - texX;

        return {
            dist: dist * wallSize,
            tile: Number(map[mapY][mapX]),
            side,
            texX,
            mapX,
            mapY,
            passThrough: passThroughDoor
        };
    }

    /**
     * Main render function - call this every frame
     * @param {Object} player - Player object with x, y, angle properties
     * @param {Array} map - 2D array representing the level layout
     * @param {Array} sprites - Array of sprite objects to render
     * @param {number} offsetY - Vertical offset for head bob effect (default: 0)
     */
    render(player, map, sprites = [], offsetY = 0) {
        if (this.isLevelReady && this.raycaster) {

            console.log(`Player Pos: ${Math.floor(this.player.x)}, ${Math.floor(this.player.y)}`);
            console.log(`Current Tile: ${this.map[Math.floor(this.player.y / 64)][Math.floor(this.player.x / 64)]}`);

        }
        const playerRad = player.angle * (Math.PI / 180);

        // 1. Draw Floor & Ceiling
        this.renderFloorCeiling(player, playerRad, offsetY);

        const zBuffer = new Array(this.width);
        const minSpriteY = new Float32Array(this.width).fill(0);           // Clip Top
        const maxSpriteY = new Float32Array(this.width).fill(this.height); // Clip Bottom

        // 2. Wall Loop
        for (let x = 0; x < this.width; x++) {
            const rayAngle = playerRad - Math.atan((x - this.width / 2) / this.distToProjPlane);
            const cosAngle = Math.cos(rayAngle - playerRad);
            const wall = this.castRay(player.x, player.y, rayAngle, map);

            if (wall) {
                const wallDistCorrected = wall.dist * cosAngle;

                if (wall.passThrough) {
                    const p = wall.passThrough;
                    const doorDistCorrected = p.dist * cosAngle;

                    // Z-Buffer: Let sprites try to draw so we can clip them manually
                    zBuffer[x] = wallDistCorrected;

                    // Calculate where the door is on screen for clipping
                    const fullHeight = (this.wallSize / doorDistCorrected) * this.distToProjPlane;
                    const visibleHeight = fullHeight * (1.0 - p.vOffset);
                    const yStart = (this.height - fullHeight) / 2 + offsetY;

                    if (p.dir === 'up') {
                        // Door is at top, gap is at floor
                        minSpriteY[x] = yStart + visibleHeight;
                    } else if (p.dir === 'down') {
                        // Door is at bottom, gap is at ceiling
                        maxSpriteY[x] = yStart + (fullHeight * p.vOffset);
                    }

                    wall.passThrough.correctedDist = doorDistCorrected;
                } else {
                    zBuffer[x] = wallDistCorrected;
                }

                this.drawWallColumn(x, wallDistCorrected, wall, offsetY);
            } else {
                zBuffer[x] = Infinity;
            }
        }

        // 3. Sprite Loop
        if (sprites.length > 0) {
            this.renderSprites(player, sprites, zBuffer, minSpriteY, maxSpriteY, offsetY);
        }

        const bufferTexture = this.scene.textures.get('raycaster_buffer');
        if (bufferTexture) bufferTexture.refresh();
    }

    // Change 1: Pass the wall object down so we have the .isJamb property
    drawWallColumn(x, dist, wall, offsetY) {
        this._renderSingleColumn(x, dist, wall, offsetY);
        if (wall.passThrough) {
            this._renderSingleColumn(x, wall.passThrough.correctedDist, wall.passThrough, offsetY);
        }
    }

    // Change 2: Call applyShading at the end of the column draw
    _renderSingleColumn(x, dist, wall, offsetY) {
        const wallHeight = Math.floor((this.wallSize / dist) * this.distToProjPlane);
        const yStart = (this.height - wallHeight) / 2 + offsetY;
        const texKey = wall.isJamb ? (this.scene.doorManager.getJambTexture(wall.tile) || this.textureKeys[1]) : this.textureKeys[wall.tile];

        if (this.scene.textures.exists(texKey)) {
            const tex = this.scene.textures.get(texKey).getSourceImage();
            const texX = Math.floor(wall.texX * tex.width);

            let sY = 0, sH = tex.height, dY = yStart, dH = wallHeight;

            if (wall.dir === 'up') {
                const cut = wall.vOffset;
                sY = tex.height * cut;
                sH = tex.height * (1.0 - cut);
                dH = wallHeight * (1.0 - cut);
            } else if (wall.dir === 'down') {
                const cut = wall.vOffset;
                sH = tex.height * (1.0 - cut);
                dH = wallHeight * (1.0 - cut);
                dY = yStart + (wallHeight - dH);
            }

            if (dH > 0) {
                this.ctx.drawImage(tex, texX, sY, 1, sH, x, dY, 1, dH);

                // --- ADD THIS LINE TO FIX JAMB SHADOWS ---
                this.applyShading(x, dY, 1, dH, wall, dist);
            }
        }
    }



    applyShading(x, y, w, h, wall, dist) {
        // Jamb Shadow
        if (wall.isJamb) {
            // Need to fetch offset freshly for jambs (they aren't passThrough objects)
            const currentOffset = this.scene.doorManager.getOffset(wall.mapX, wall.mapY);
            const shadow = 0.6 * (1 - currentOffset);
            if (shadow > 0) {
                this.ctx.fillStyle = `rgba(0,0,0,${shadow})`;
                this.ctx.fillRect(x, y, w, h);
            }
        } else if (wall.side === 1) {
            this.ctx.fillStyle = 'rgba(0,0,0,0.2)';
            this.ctx.fillRect(x, y, w, h);
        }

        // Fog
        const isEmissive = this.emissiveTiles.includes(wall.tile);
        if (this.scene.fog && !isEmissive) {
            this.scene.fog.apply(this.ctx, x, y, w, h, dist);
        }
    }

    renderSprites(player, sprites, zBuffer, minSpriteY, maxSpriteY, offsetY = 0) {
        const playerRad = player.angle * (Math.PI / 180);
        const sortedSprites = [...sprites].map(s => {
            const dx = s.x - player.x, dy = s.y - player.y;
            return { ...s, distSq: dx * dx + dy * dy, dx, dy };
        }).sort((a, b) => b.distSq - a.distSq);

        for (const sprite of sortedSprites) {
            let spriteAngle = Math.atan2(-sprite.dy, sprite.dx) - playerRad;
            spriteAngle = Math.atan2(Math.sin(spriteAngle), Math.cos(spriteAngle));
            if (Math.cos(spriteAngle) <= 0) continue;

            const realDist = Math.sqrt(sprite.distSq) * Math.cos(spriteAngle);
            if (realDist < 10) continue;

            const fullWallHeight = Math.abs((this.height * this.wallSize) / realDist);
            const spriteHeight = fullWallHeight * (sprite.scale || 1.0);
            const spriteWidth = spriteHeight;
            const screenX = (0.5 * (1 - Math.tan(spriteAngle) / Math.tan(this.fov / 2))) * this.width;

            const tex = this.scene.textures.get(sprite.texture).getSourceImage();
            const drawY = Math.floor((this.height / 2) + (fullWallHeight / 2) - spriteHeight + offsetY + (sprite.yOffset || 0));

            const startStripe = Math.max(0, Math.floor(screenX - spriteWidth / 2));
            const endStripe = Math.min(this.width - 1, Math.floor(screenX + spriteWidth / 2));

            for (let columnX = startStripe; columnX <= endStripe; columnX++) {
                if (realDist < zBuffer[columnX]) {
                    const texX = Math.floor(((columnX - (screenX - spriteWidth / 2)) / spriteWidth) * tex.width);
                    const clipTop = minSpriteY[columnX];
                    const clipBottom = maxSpriteY[columnX];

                    const startY = Math.max(drawY, Math.floor(clipTop));
                    const endY = Math.min(Math.floor(drawY + spriteHeight), Math.floor(clipBottom));

                    if (startY < endY) {
                        const yOffsetInSprite = startY - drawY;
                        const texYStart = (yOffsetInSprite / spriteHeight) * tex.height;
                        const texH = ((endY - startY) / spriteHeight) * tex.height;

                        this.ctx.drawImage(tex, texX, texYStart, 1, texH, columnX, startY, 1, endY - startY);
                    }
                }
            }
        }
    }

    renderFloorCeiling(player, playerAngle, offsetY) {
        const width = this.width;
        const height = this.height;
        const pixels = this.pixels;

        const rayDirX0 = Math.cos(playerAngle + this.fov / 2);
        const rayDirY0 = -Math.sin(playerAngle + this.fov / 2);
        const rayDirX1 = Math.cos(playerAngle - this.fov / 2);
        const rayDirY1 = -Math.sin(playerAngle - this.fov / 2);

        for (let y = 0; y < height; y++) {
            const isFloor = y > height / 2 + offsetY;
            const p = isFloor ? (y - height / 2 - offsetY) : (height / 2 + offsetY - y);
            if (p === 0) continue;

            const camZ = 0.5 * height;
            const rowDist = camZ / p;
            const worldDist = rowDist * this.wallSize;

            // Get Fog from add-on
            let fogLevel = 1.0;
            if (this.scene.fog) {
                fogLevel = 1.0 - this.scene.fog.getAlpha(worldDist);
            }

            const floorStepX = rowDist * (rayDirX1 - rayDirX0) / width;
            const floorStepY = rowDist * (rayDirY1 - rayDirY0) / width;

            let floorX = (player.x / this.wallSize) + rowDist * rayDirX0;
            let floorY = (player.y / this.wallSize) + rowDist * rayDirY0;

            // Determine which texture data to use
            const tex = isFloor ? this.floorTexture : this.ceilingTexture;

            for (let x = 0; x < width; x++) {
                let color;

                if (tex) {
                    // Map world coordinates to texture coordinates (0 to width/height - 1)
                    const tx = Math.floor(tex.width * (floorX - Math.floor(floorX))) & (tex.width - 1);
                    const ty = Math.floor(tex.height * (floorY - Math.floor(floorY))) & (tex.height - 1);

                    color = tex.pixels[ty * tex.width + tx];
                } else {
                    // Fallback to checkerboard if texture missing
                    color = ((Math.floor(floorX) + Math.floor(floorY)) & 1) ? 0xFF444444 : 0xFF888888;
                }

                // --- Apply Fog Shading (Bitwise extraction) ---
                if (fogLevel < 1.0) {
                    const r = (color & 0xFF) * fogLevel;
                    const g = ((color >> 8) & 0xFF) * fogLevel;
                    const b = ((color >> 16) & 0xFF) * fogLevel;
                    color = (0xFF << 24) | (b << 16) | (g << 8) | r;
                }

                pixels[y * width + x] = color;

                floorX += floorStepX;
                floorY += floorStepY;
            }
        }
        this.ctx.putImageData(this.imageBuffer, 0, 0);
    }

    getTextureData(key) {
        if (!this.scene.textures.exists(key)) return null;
        const tex = this.scene.textures.get(key).getSourceImage();

        // Draw to a temporary canvas to get the raw pixel data
        const canvas = document.createElement('canvas');
        canvas.width = tex.width;
        canvas.height = tex.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(tex, 0, 0);

        const imgData = ctx.getImageData(0, 0, tex.width, tex.height);
        return {
            pixels: new Uint32Array(imgData.data.buffer),
            width: tex.width,
            height: tex.height
        };
    }

}