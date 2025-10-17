const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        unique: true
    },
    username: String,
    
    // نظام الاقتصاد
    balance: {
        type: Number,
        default: 0
    },
    bank: {
        type: Number,
        default: 0
    },
    lastDaily: Date,
    lastWeekly: Date,
    
    // نظام الاستثمار
    investments: [{
        amount: Number,
        type: String, // 'safe', 'medium', 'risky'
        startDate: Date,
        lastClaim: Date,
        totalEarned: {
            type: Number,
            default: 0
        }
    }],
    
    // نظام جرب حظك
    gambling: {
        totalWon: {
            type: Number,
            default: 0
        },
        totalLost: {
            type: Number,
            default: 0
        },
        lastGamble: Date,
        streak: {
            type: Number,
            default: 0
        },
        bestStreak: {
            type: Number,
            default: 0
        }
    },
    
    // نظام التسوية العام
    globalXp: {
        type: Number,
        default: 0
    },
    globalLevel: {
        type: Number,
        default: 1
    },
    
    // نظام التسوية لكل خادم
    serverLevels: [{
        guildId: String,
        xp: {
            type: Number,
            default: 0
        },
        level: {
            type: Number,
            default: 1
        },
        lastXpGain: Date
    }],
    
    // إحصائيات المستخدم
    commandsUsed: {
        type: Number,
        default: 0
    },
    messagesCount: {
        type: Number,
        default: 0
    },
    
    // الإنجازات
    achievements: [{
        name: String,
        description: String,
        unlockedAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // الملف الشخصي
    profile: {
        bio: String,
        color: {
            type: String,
            default: '#FF6B6B'
        },
        background: String,
        badges: [String]
    },
    
    // الإعدادات
    settings: {
        dmNotifications: {
            type: Boolean,
            default: true
        },
        language: {
            type: String,
            default: 'ar'
        }
    },
    
    // نظام التحديات
    challenges: {
        completed: [{
            challengeId: String,
            completedAt: Date,
            reward: {
                money: Number,
                xp: Number,
                badge: String
            }
        }],
        current: [{
            challengeId: String,
            progress: {
                type: Number,
                default: 0
            },
            startedAt: {
                type: Date,
                default: Date.now
            }
        }],
        dailyStats: {
            messagesCount: {
                type: Number,
                default: 0
            },
            commandsUsed: {
                type: Number,
                default: 0
            },
            gamblingWins: {
                type: Number,
                default: 0
            },
            investmentsMade: {
                type: Number,
                default: 0
            },
            lastReset: {
                type: Date,
                default: Date.now
            }
        }
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
