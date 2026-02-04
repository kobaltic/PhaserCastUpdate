/**
 * DemoGame.js - Main Game Scene
 * 
 * This is the main game scene that coordinates all add-ons and handles
 * the core game loop. It demonstrates how to integrate all the raycasting
 * engine components and add-ons together.
 * 
 * Architecture Overview:
 * - RaycasterEngine: Renders the 3D view
 * - Add-Ons: Modular systems that extend functionality
 * - LevelLoader: Manages level data and asset loading
 * - Player Object: Simple {x, y, angle} object for position/rotation
 * 
 * Add-On Integration Summary:
 * ============================
 * 
 * SINGLE-STEP ADD-ONS (Constructor only):
 * - Fog: this.fog = new Fog('#000000', 700);
 * - Inventory: this.inventory = new Inventory(this);
 * - NotificationUI: this.notifications = new NotificationUI(this);
 * 
 * TWO-STEP ADD-ONS (Constructor + Update):
 * - HeadBob: Constructor + update(isMoving) -> returns bobOffset
 * - SpriteAnimator: Constructor + update(sprites)
 * - TextureAnimator: Constructor + update()
 * - DoorManager: Constructor + update()
 * - FPSCounter: Constructor + update()
 * 
 * THREE-STEP ADD-ONS (Constructor + Create + Update):
 * - Weapon: Constructor (after textures loaded) + update(bobOffset, isMoving)
 * - ScreenFade: Constructor + fadeOut()/fadeIn() async methods
 * - LevelUI: Constructor + showTitle(text, duration) async method
 * 
 * MULTI-STEP ADD-ONS (See individual file docs):
 * - MiniMap: 5 integration points (see MiniMap.js)
 * - LevelLoader: Complex system for loading levels from JSON
 * - TextureManager: Preload only, provides texture path lookups
 * - SoundManager: Preload + play()/playSpatial() methods
 * 
 * Game Loop Flow:
 * ===============
 * 1. handleMovement() - Process input
 * 2. headbob.update() - Calculate camera bob
 * 3. inventory.checkCollisions() - Check for pickups
 * 4. spriteAnimator.update() - Animate sprites
 * 5. textureAnimator.update() - Cycle animated textures
 * 6. raycaster.render() - Render 3D view
 * 7. weapon.update() - Update weapon sprite
 * 8. minimap.update() - Update minimap (if visible)
 * 9. doorManager.update() - Animate doors
 * 10. fpsCounter.update() - Update FPS display
 */

import RaycasterEngine from '../engine/RaycasterEngine.js';
import MiniMap from '../add-ons/MiniMap.js';
import HeadBob from '../add-ons/HeadBob.js';
import Weapon from '../add-ons/Weapon.js';
import Fog from '../add-ons/Fog.js';
import Inventory from '../add-ons/Inventory.js';
import LevelLoader from '../add-ons/LevelLoader.js';
import ScreenFade from '../add-ons/ScreenFade.js';
import LevelUI from '../add-ons/LevelUI.js';
import SpriteAnimator from '../add-ons/SpriteAnimator.js';
import DoorManager from '../add-ons/DoorManager.js';
import FPSCounter from '../add-ons/FPSCounter.js';
import TextureManager from '../add-ons/TextureManager.js';
import SoundManager from '../add-ons/SoundManager.js';
import TextureAnimator from '../add-ons/TextureAnimator.js';
import NotificationUI from '../add-ons/NotificationUI.js';

export class DemoGame extends Phaser.Scene {
    constructor() {
        super('DemoGame');

        // === Player State ===
        this.player = {};  // Will be populated with {x, y, angle} by LevelLoader
        this.isMoving = false;  // Tracks if player is moving for animations

        // === Mobile Controls ===
        this.controls = { left: false, right: false, up: false, down: false };

        // === UI State ===
        this.showMap = false;  // MiniMap visibility toggle

        // === Add-Ons Initialized in Constructor ===
        this.fog = new Fog('#000000', 700);
        this.inventory = new Inventory(this);
    }

    preload() {
        // === STEP 1: Initialize Managers ===
        this.textureManager = new TextureManager(this);
        this.soundManager = new SoundManager(this);
        this.levelLoader = new LevelLoader(this);

        // === STEP 2: Queue Assets for Loading ===
        this.soundManager.preload(['door_open', 'door_close', 'step_stone']);
        // this.load.json('level1', 'levels/level1.json');
        this.levelLoader.queueFile('level1');
        this.levelLoader.queueFile('level2');
    }

    create() {
        // === Initialize Add-Ons ===
        this.levelUI = new LevelUI(this);
        this.fade = new ScreenFade(this);
        this.spriteAnimator = new SpriteAnimator(this);
        this.textureAnimator = new TextureAnimator(this);
        this.headbob = new HeadBob(this);
        this.doorManager = new DoorManager(this);
        this.fpsCounter = new FPSCounter(this);
        this.notifications = new NotificationUI(this);

        // === Initialize Core Data Structures ===
        this.sprites = [];  // World sprites (barrels, pickups, etc.)
        this.map = [];      // 2D array representing level layout

        // === Setup Input ===
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys({
            M: Phaser.Input.Keyboard.KeyCodes.M,      // Toggle minimap
            SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE  // Interact with doors
        });

        // === Load Global Assets Then Level ===
        // Some assets (gun, UI) need to load before level
        this.levelLoader.loadGlobalAssets(() => {
            this.weapon = new Weapon(this, 'gun');
            this.createMobileControls();
            this.levelLoader.load('level1');
        });

        // === Initialize Raycaster Engine ===
        this.raycaster = new RaycasterEngine(this, {
            x: 0, y: 0,
            width: 320,           // Low-res for retro feel
            height: 200,
            displayScale: 2,      // Scale up to 640x400
            doorIds: [],          // Will be populated by LevelLoader
            displayX: -.12,       // Fine-tune positioning
            displayY: 0.0,
            emissiveTiles: [90]   // Tiles that glow (no shading)
        });

        // === Initialize MiniMap ===
        // Note: map reference will be updated by LevelLoader
        this.minimap = new MiniMap(this, {
            map: this.map,
            player: this.player,
            x: 20, y: 20,
            blockSize: 10
        });
        this.minimap.setVisible(false);  // Start hidden
    }

    update() {
        // Wait for level to fully load before starting game loop
        if (!this.levelLoader.isLevelReady) return;

        // === GAME LOOP ===

        // 1. Process player movement
        this.handleMovement();
        const bobOffset = this.headbob.update(this.isMoving);

        // 2. Check for item pickups (before rendering so picked items don't flash)
        this.inventory.checkCollisions(this.player.x, this.player.y, this.sprites);

        // 3. Update animations
        this.spriteAnimator.update(this.sprites);

        // 4. Update animated textures (water, fire, etc.)
        if (this.textureAnimator) {
            this.textureAnimator.update();
        }

        // 5. Render 3D view
        this.raycaster.render(this.player, this.map, this.sprites, bobOffset);

        // 6. Update weapon sprite position
        this.weapon.update(bobOffset, this.isMoving);

        // 7. Toggle minimap with M key
        if (this.keys && this.keys.M && Phaser.Input.Keyboard.JustDown(this.keys.M)) {
            this.showMap = !this.showMap;
            this.minimap.setVisible(this.showMap);
        }

        // 8. Update minimap display
        this.minimap.update();

        // 9. Interact with doors using SPACE key
        if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) {
            this.interact();
        }

        // 10. Update door animations
        this.doorManager.update();

        // 11. Update FPS display
        this.fpsCounter.update();
    }

    /**
     * Handle player movement input
     * Processes keyboard and mobile controls, updates player position
     */
    handleMovement() {
        // Prevent movement during level transitions
        if (this.isChangingLevel) return;

        const turnSpeed = 2.5;  // Degrees per frame
        const walkSpeed = 3;    // Pixels per frame

        // Rotation
        if (this.cursors.left.isDown || this.controls.left) this.player.angle += turnSpeed;
        if (this.cursors.right.isDown || this.controls.right) this.player.angle -= turnSpeed;

        // Movement
        if (this.cursors.up.isDown || this.controls.up) {
            this.movePlayer(walkSpeed);
            this.isMoving = true;
        } else if (this.cursors.down.isDown || this.controls.down) {
            this.movePlayer(-walkSpeed);
            this.isMoving = true;
        } else {
            this.isMoving = false;
        }
    }

    /**
     * Check if a world coordinate is walkable (collision detection)
     * Tests 4 corners of player bounding box against walls, doors, and sprites
     * @param {number} x - X coordinate to check
     * @param {number} y - Y coordinate to check
     * @returns {boolean} True if walkable, false if blocked
     */
    isWalkable(x, y) {
        const playerRadius = 20;
        const checkPoints = [
            { x: x - playerRadius, y: y - playerRadius },
            { x: x + playerRadius, y: y - playerRadius },
            { x: x - playerRadius, y: y + playerRadius },
            { x: x + playerRadius, y: y + playerRadius }
        ];

        let standingOnExit = false;

        // 1. Physical Wall Check
        for (let point of checkPoints) {
            const mapX = Math.floor(point.x / 64);
            const mapY = Math.floor(point.y / 64);

            // Bounds Check
            if (mapY < 0 || mapY >= this.map.length || mapX < 0 || mapX >= this.map[0].length) {
                return false;
            }

            const tile = this.map[mapY][mapX];

            // Door Collision Logic
            if (this.raycaster.doorIds.includes(tile)) {
                const openAmount = this.doorManager.getOffset(mapX, mapY);
                // If the door is less than 80% open, treat it as a solid wall
                if (openAmount < 0.8) {
                    return false;
                }
                continue;
            }

            if (tile === 90) {
                standingOnExit = true;
            } else if (tile !== 0) {
                return false;
            }
        }

        // 2. Sprite Collision Check
        for (let i = this.sprites.length - 1; i >= 0; i--) {
            const sprite = this.sprites[i];
            const dx = x - sprite.x;
            const dy = y - sprite.y;
            const distanceSq = dx * dx + dy * dy;
            const minDistance = playerRadius + (sprite.radius || 20);

            if (distanceSq < minDistance * minDistance) {
                if (!sprite.isPickup) {
                    return false;
                }
            }
        }

        // 3. Trigger Level Complete
        if (standingOnExit) {
            this.completeLevel();
        }

        return true;
    }

    movePlayer(speed) {
        const rad = this.player.angle * (Math.PI / 180);
        const dx = Math.cos(rad) * speed;
        const dy = Math.sin(rad) * speed;

        const nextX = this.player.x + dx;
        const nextY = this.player.y - dy;

        // Sliding collision - try X and Y separately
        if (this.isWalkable(nextX, this.player.y)) {
            this.player.x = nextX;
        }

        if (this.isWalkable(this.player.x, nextY)) {
            this.player.y = nextY;
        }
    }

    createMobileControls() {
        const createBtn = (x, y, key, dir, angle) => {
            const btn = this.add.image(x, y, key).setInteractive();
            if (angle) btn.angle = angle;
            btn.setScrollFactor(0);

            btn.on('pointerdown', () => { this.controls[dir] = true; });
            btn.on('pointerup', () => { this.controls[dir] = false; });
            btn.on('pointerout', () => { this.controls[dir] = false; });
            return btn;
        };

        createBtn(90, 470, 'arrow_ui', 'right');
        createBtn(5, 455, 'arrow_ui', 'left', 180).setOrigin(1, 1);
        createBtn(70, 420, 'arrow_ui', 'up', 270).setOrigin(1, 1);
        createBtn(38, 520, 'arrow_ui', 'down', 90).setOrigin(1, 1);
    }

    async completeLevel() {
        if (this.isChangingLevel) return;
        this.isChangingLevel = true;

        await this.fade.fadeOut(800);

        const levelData = this.cache.json.get('level2');
        this.levelLoader.load('level2');

        if (this.minimap) this.minimap.map = this.map;
        await this.fade.fadeIn(800);

        if (levelData && levelData.name) {
            await this.levelUI.showTitle(levelData.name);
        }

        this.isChangingLevel = false;
    }

    interact() {
        const reach = 80;
        const angleRad = this.player.angle * (Math.PI / 180);

        const targetX = Math.floor((this.player.x + Math.cos(angleRad) * reach) / this.raycaster.wallSize);
        const targetY = Math.floor((this.player.y - Math.sin(angleRad) * reach) / this.raycaster.wallSize);

        // Bounds check
        if (targetY < 0 || targetY >= this.map.length || targetX < 0 || targetX >= this.map[0].length) return;

        const tileID = this.map[targetY][targetX];

        // If it's an interactive door, trigger it
        if (this.raycaster.doorIds.includes(Number(tileID))) {
            const isOpening = this.doorManager.toggleDoor(targetX, targetY);

            // Calculate distance for spatial audio
            const dx = (targetX * 64 + 32) - this.player.x;
            const dy = (targetY * 64 + 32) - this.player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            this.soundManager.playSpatial(isOpening ? 'door_open' : 'door_close', dist);
        }
    }
}