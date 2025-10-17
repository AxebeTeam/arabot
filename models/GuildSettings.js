const mongoose = require('mongoose');

const guildSettingsSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true,
        unique: true
    },
    prefix: {
        type: String,
        default: '!'
    },
    
    // نظام الترحيب
    welcomeEnabled: {
        type: Boolean,
        default: false
    },
    welcomeChannelId: String,
    welcomeMessage: {
        type: String,
        default: 'مرحباً {user}! أهلاً وسهلاً بك في **{server}**'
    },
    
    // نظام الوداع
    goodbyeEnabled: {
        type: Boolean,
        default: false
    },
    goodbyeChannelId: String,
    goodbyeMessage: {
        type: String,
        default: 'وداعاً **{user}**! نتمنى لك التوفيق'
    },
    
    // الرول التلقائي
    autoRoleId: String,
    
    // نظام الإدارة
    moderationEnabled: {
        type: Boolean,
        default: true
    },
    modLogChannelId: String,
    muteRoleId: String,
    maxWarns: {
        type: Number,
        default: 3
    },
    
    // نظام الحماية
    antiSpamEnabled: {
        type: Boolean,
        default: false
    },
    antiRaidEnabled: {
        type: Boolean,
        default: false
    },
    spamThreshold: {
        type: Number,
        default: 5
    },
    raidThreshold: {
        type: Number,
        default: 10
    },
    
    // نظام التسوية
    levelingEnabled: {
        type: Boolean,
        default: false
    },
    levelUpChannelId: String,
    
    // نظام الاقتصاد
    economyEnabled: {
        type: Boolean,
        default: false
    },
    dailyAmount: {
        type: Number,
        default: 100
    },
    
    // الأوامر المخصصة
    customCommands: [{
        name: String,
        response: String,
        createdBy: String,
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // الأذونات
    permissions: {
        adminRoles: [String],
        modRoles: [String],
        djRoles: [String]
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('GuildSettings', guildSettingsSchema);
