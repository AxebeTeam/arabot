const mongoose = require('mongoose');

const challengeSchema = new mongoose.Schema({
    challengeId: {
        type: String,
        required: true,
        unique: true
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'special'],
        required: true
    },
    category: {
        type: String,
        enum: ['messages', 'commands', 'gambling', 'investment', 'level', 'social'],
        required: true
    },
    target: {
        type: Number,
        required: true
    },
    reward: {
        money: {
            type: Number,
            default: 0
        },
        xp: {
            type: Number,
            default: 0
        },
        badge: String
    },
    difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard', 'legendary'],
        default: 'easy'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    startDate: {
        type: Date,
        default: Date.now
    },
    endDate: Date,
    completedBy: [{
        userId: String,
        completedAt: {
            type: Date,
            default: Date.now
        },
        progress: {
            type: Number,
            default: 0
        }
    }],
    requirements: {
        minLevel: {
            type: Number,
            default: 1
        },
        minBalance: {
            type: Number,
            default: 0
        }
    }
}, {
    timestamps: true
});

// فهرس للبحث السريع
challengeSchema.index({ type: 1, isActive: 1 });
challengeSchema.index({ category: 1, isActive: 1 });

module.exports = mongoose.model('Challenge', challengeSchema);
