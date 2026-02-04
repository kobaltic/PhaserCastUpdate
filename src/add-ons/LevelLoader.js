export default class LevelLoader {
    constructor(scene) {
        this.scene = scene;
        this.isLevelReady = false;
        // Optional: Mapping keys to paths so you don't need paths in DemoGame
        this.levelPaths = {
            'level1': 'levels/level1.json',
            'level2': 'levels/level2.json'
        };
    }

    /**
     * Call this in PRELOAD to queue the JSON file download.
     */
    queueFile(key) {
        const path = this.levelPaths[key];
        if (path) {
            this.scene.load.json(key, path);
        } else {
            console.error(`LevelLoader: No path defined for ${key}`);
        }
    }

    loadGlobalAssets(callback) {
        const globals = ['gun', 'arrow_ui'];
        let needsLoad = false;

        globals.forEach(key => {
            const path = this.scene.textureManager.getFilePath(key);
            if (path && !this.scene.textures.exists(key)) {
                this.scene.load.image(key, path);
                needsLoad = true;
            }
        });

        if (needsLoad) {
            this.scene.load.once('complete', callback);
            this.scene.load.start();
        } else {
            callback();
        }
    }

    load(jsonKey) {
        const data = this.scene.cache.json.get(jsonKey);
        if (!data) {
            console.error(`Level data for ${jsonKey} not found!`);
            return;
        }

        this.isLevelReady = false;
        let texturesToLoad = false;

        // 1. QUEUE TEXTURES
        if (data.textureLookup) {
            for (let [tileId, textureKey] of Object.entries(data.textureLookup)) {
                const path = this.scene.textureManager.getFilePath(textureKey);

                if (path && !this.scene.textures.exists(textureKey)) {
                    this.scene.load.image(textureKey, path);
                    texturesToLoad = true;
                }

                // Assign the key to the Raycaster immediately
                this.scene.raycaster.textureKeys[Number(tileId)] = textureKey;
            }
        }

        // Queue Floor/Ceiling
        if (data.floorTexture) {
            const path = this.scene.textureManager.getFilePath(data.floorTexture);
            if (path && !this.scene.textures.exists(data.floorTexture)) {
                this.scene.load.image(data.floorTexture, path);
                texturesToLoad = true;
            }
        }
        if (data.ceilingTexture) {
            const path = this.scene.textureManager.getFilePath(data.ceilingTexture);
            if (path && !this.scene.textures.exists(data.ceilingTexture)) {
                this.scene.load.image(data.ceilingTexture, path);
                texturesToLoad = true;
            }
        }

        // Queue Sprites
        if (data.spriteLookup) {
            for (let key in data.spriteLookup) {
                const config = data.spriteLookup[key];
                const path = this.scene.textureManager.getFilePath(config.texture);
                if (path && !this.scene.textures.exists(config.texture)) {
                    this.scene.load.image(config.texture, path);
                    texturesToLoad = true;
                }
            }
        }

        // Queue Door Textures
        if (data.doorLookup) {
            for (let id in data.doorLookup) {
                const config = data.doorLookup[id];

                // Load door panel texture
                if (config.texture) {
                    const path = this.scene.textureManager.getFilePath(config.texture);
                    if (path && !this.scene.textures.exists(config.texture)) {
                        this.scene.load.image(config.texture, path);
                        texturesToLoad = true;
                    }
                }

                // Load jamb texture if it exists
                if (config.jambTexture) {
                    const path = this.scene.textureManager.getFilePath(config.jambTexture);
                    if (path && !this.scene.textures.exists(config.jambTexture)) {
                        this.scene.load.image(config.jambTexture, path);
                        texturesToLoad = true;
                    }
                }
            }
        }

        // Queue Animated Texture Frames
        if (data.animationLookup) {
            for (let tileId in data.animationLookup) {
                const config = data.animationLookup[tileId];
                if (config.frames && Array.isArray(config.frames)) {
                    config.frames.forEach(frameKey => {
                        const path = this.scene.textureManager.getFilePath(frameKey);
                        if (path && !this.scene.textures.exists(frameKey)) {
                            this.scene.load.image(frameKey, path);
                            texturesToLoad = true;
                        }
                    });
                }
            }
        }

        // 2. SETUP DATA (Map, Player, etc.)
        this.setupMapData(data);

        // 3. START LOAD OR FINISH IMMEDIATELY
        if (texturesToLoad) {
            this.scene.load.once('complete', () => {
                this.finalizeLevel(data);
            });
            this.scene.load.start();
        } else {
            this.finalizeLevel(data);
        }
    }

    setupMapData(data) {
        // Basic map setup (happens instantly)
        if (data.emissiveTiles) this.scene.raycaster.emissiveTiles = data.emissiveTiles;

        this.scene.map = data.map;
        this.scene.player.angle = data.player?.angle || 0;

        // Reset Sprites
        this.scene.sprites = [];

        const blockSize = 64;
        for (let row = 0; row < this.scene.map.length; row++) {
            for (let col = 0; col < this.scene.map[row].length; col++) {
                const tileValue = this.scene.map[row][col];

                // Player spawn point
                if (tileValue === 99) {
                    this.scene.player.x = (col * blockSize) + (blockSize / 2);
                    this.scene.player.y = (row * blockSize) + (blockSize / 2);
                    this.scene.map[row][col] = 0;
                }
                // Sprite from lookup
                else if (data.spriteLookup && data.spriteLookup[tileValue]) {
                    const config = data.spriteLookup[tileValue];
                    this.scene.sprites.push({
                        x: (col * blockSize) + (blockSize / 2),
                        y: (row * blockSize) + (blockSize / 2),
                        texture: config.texture,  // Explicitly set texture
                        scale: config.scale || 1,
                        radius: config.radius || 20,
                        isPickup: config.isPickup || false,
                        bobAmount: config.bobAmount || 0,
                        bobSpeed: config.bobSpeed || 0.05,
                        yOffset: 0
                    });
                    this.scene.map[row][col] = 0;
                }
            }
        }
    }

    finalizeLevel(data) {


        // 1. Map Walls
        if (data.textureLookup) {
            for (let [id, key] of Object.entries(data.textureLookup)) {
                this.scene.raycaster.textureKeys[Number(id)] = key;
            }
        } else {
            console.warn("WARNING: No textureLookup found in JSON! Walls will be invisible.");
        }

        // 2. Map Doors
        if (data.doorLookup) {
            this.scene.doorManager.syncWithLevel(data.doorLookup);
            for (let id in data.doorLookup) {
                const numericId = Number(id);
                const config = data.doorLookup[id];

                this.scene.raycaster.textureKeys[numericId] = config.texture;

                // Register as Door
                if (!this.scene.raycaster.doorIds.includes(numericId)) {
                    this.scene.raycaster.doorIds.push(numericId);
                }
            }

        }

        // 3. Pixel Data for Floor/Ceiling
        if (data.floorTexture) {
            if (this.scene.textures.exists(data.floorTexture)) {
                this.scene.raycaster.floorTexture = this.scene.raycaster.getTextureData(data.floorTexture);
            }
        }
        if (data.ceilingTexture) {
            if (this.scene.textures.exists(data.ceilingTexture)) {
                this.scene.raycaster.ceilingTexture = this.scene.raycaster.getTextureData(data.ceilingTexture);
            }
        }

        // 4. Register Animated Textures
        if (data.animationLookup) {
            this.scene.textureAnimator.registerFromJSON(data.animationLookup);

        }

        // 5. Update MiniMap reference
        if (this.scene.minimap) {
            this.scene.minimap.map = this.scene.map;
        }

        this.isLevelReady = true;

    }
}