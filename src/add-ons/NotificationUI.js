export default class NotificationUI {
    constructor(scene) {
        this.scene = scene;

        // Create the text object at the bottom center
        this.messageText = scene.add.text(scene.scale.width / 2, scene.scale.height - 80, '', {
            fontSize: '18px',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4,
            align: 'center',
            fontFamily: 'monospace'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2000);

        this.currentTween = null;
    }

    /**
     * Display a temporary message to the player.
     * @param {string} text - The message to show.
     * @param {number} duration - How long to stay visible (ms).
     */
    showMessage(text, duration = 2000) {
        // Kill existing animation if a new message comes in fast
        if (this.currentTween) this.currentTween.stop();

        this.messageText.setText(text);
        this.messageText.setAlpha(1);

        // Simple fade out after a delay
        this.currentTween = this.scene.tweens.add({
            targets: this.messageText,
            alpha: 0,
            delay: duration,
            duration: 500,
            onComplete: () => {
                this.messageText.setText('');
            }
        });
    }
}