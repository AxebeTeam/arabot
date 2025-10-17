const { Events } = require('discord.js');
const User = require('../models/User');
const Challenge = require('../models/Challenge');

module.exports = {
    name: Events.MessageCreate,
    async execute(message) {
        if (message.author.bot) return;
        
        try {
            // البحث عن المستخدم أو إنشاؤه
            let userData = await User.findOne({ userId: message.author.id });
            if (!userData) {
                userData = new User({
                    userId: message.author.id,
                    username: message.author.username
                });
            }
            
            // تحديث عداد الرسائل
            userData.messagesCount += 1;
            
            // تحديث إحصائيات التحديات اليومية
            await updateDailyStats(userData);
            userData.challenges.dailyStats.messagesCount += 1;
            
            // نظام XP للخادم
            let serverLevel = userData.serverLevels.find(sl => sl.guildId === message.guild.id);
            if (!serverLevel) {
                serverLevel = {
                    guildId: message.guild.id,
                    xp: 0,
                    level: 1,
                    lastXpGain: null
                };
                userData.serverLevels.push(serverLevel);
            }
            
            // التحقق من التبريد (دقيقة واحدة بين كل XP)
            const now = new Date();
            if (!serverLevel.lastXpGain || now - serverLevel.lastXpGain >= 60000) {
                // إضافة XP عشوائي (15-25)
                const xpGain = Math.floor(Math.random() * 11) + 15;
                serverLevel.xp += xpGain;
                serverLevel.lastXpGain = now;
                
                // حساب المستوى الجديد
                const newLevel = Math.floor(0.1 * Math.sqrt(serverLevel.xp));
                
                // التحقق من ارتفاع المستوى
                if (newLevel > serverLevel.level) {
                    serverLevel.level = newLevel;
                    
                    // إرسال رسالة تهنئة
                    const levelUpEmbed = {
                        color: 0x00FF00,
                        title: '🎉 تهانينا! ارتفع مستواك!',
                        description: `${message.author} وصل إلى المستوى **${newLevel}**!`,
                        fields: [
                            {
                                name: '⭐ المستوى الجديد',
                                value: `${newLevel}`,
                                inline: true
                            },
                            {
                                name: '💎 إجمالي XP',
                                value: `${serverLevel.xp.toLocaleString()}`,
                                inline: true
                            },
                            {
                                name: '🎁 مكافأة المستوى',
                                value: `${newLevel * 50} كرزة`,
                                inline: true
                            }
                        ],
                        thumbnail: {
                            url: message.author.displayAvatarURL({ dynamic: true })
                        },
                        timestamp: new Date()
                    };
                    
                    // إضافة مكافأة المستوى
                    userData.balance += newLevel * 50;
                    
                    message.channel.send({ embeds: [levelUpEmbed] });
                }
            }
            
            // تحديث تقدم التحديات
            await updateChallengeProgress(userData, message);
            
            await userData.save();
            
        } catch (error) {
            console.error('خطأ في نظام XP:', error);
        }
    },
};

async function updateDailyStats(userData) {
    const now = new Date();
    
    if (!userData.challenges) userData.challenges = {};
    if (!userData.challenges.dailyStats) userData.challenges.dailyStats = {};
    
    const lastReset = userData.challenges.dailyStats.lastReset || new Date(0);
    
    // إعادة تعيين الإحصائيات اليومية إذا مر يوم جديد
    if (now.toDateString() !== lastReset.toDateString()) {
        userData.challenges.dailyStats = {
            messagesCount: 0,
            commandsUsed: 0,
            gamblingWins: 0,
            investmentsMade: 0,
            lastReset: now
        };
    }
}

async function updateChallengeProgress(userData, message) {
    try {
        // الحصول على التحديات النشطة المتعلقة بالرسائل
        const messageChallenges = await Challenge.find({
            isActive: true,
            category: 'messages'
        });
        
        if (!userData.challenges) userData.challenges = {};
        if (!userData.challenges.current) userData.challenges.current = [];
        if (!userData.challenges.completed) userData.challenges.completed = [];
        
        for (const challenge of messageChallenges) {
            // تحقق من عدم إكمال التحدي مسبقاً
            const isCompleted = userData.challenges.completed.some(c => c.challengeId === challenge.challengeId);
            if (isCompleted) continue;
            
            // البحث عن التحدي الحالي أو إنشاؤه
            let currentChallenge = userData.challenges.current.find(c => c.challengeId === challenge.challengeId);
            if (!currentChallenge) {
                currentChallenge = {
                    challengeId: challenge.challengeId,
                    progress: 0,
                    startedAt: new Date()
                };
                userData.challenges.current.push(currentChallenge);
            }
            
            // تحديث التقدم حسب نوع التحدي
            if (challenge.type === 'daily') {
                currentChallenge.progress = userData.challenges.dailyStats.messagesCount;
            } else {
                currentChallenge.progress += 1;
            }
            
            // التحقق من إكمال التحدي
            if (currentChallenge.progress >= challenge.target) {
                // إكمال التحدي
                userData.challenges.completed.push({
                    challengeId: challenge.challengeId,
                    completedAt: new Date(),
                    reward: challenge.reward
                });
                
                // إزالة من التحديات الحالية
                userData.challenges.current = userData.challenges.current.filter(c => c.challengeId !== challenge.challengeId);
                
                // إعطاء الجائزة
                userData.balance += challenge.reward.money || 0;
                if (challenge.reward.xp) {
                    userData.globalXp += challenge.reward.xp;
                }
                
                // إرسال إشعار إكمال التحدي
                const completionEmbed = {
                    color: 0x00FF00,
                    title: '🏆 تم إكمال التحدي!',
                    description: `تهانينا! لقد أكملت تحدي **${challenge.title}**`,
                    fields: [
                        {
                            name: '💰 الجائزة',
                            value: `${challenge.reward.money?.toLocaleString() || 0} كرزة`,
                            inline: true
                        },
                        {
                            name: '⭐ XP',
                            value: `${challenge.reward.xp || 0} نقطة خبرة`,
                            inline: true
                        }
                    ],
                    timestamp: new Date()
                };
                
                if (challenge.reward.badge) {
                    completionEmbed.fields.push({
                        name: '🎖️ شارة',
                        value: challenge.reward.badge,
                        inline: true
                    });
                }
                
                message.channel.send({ embeds: [completionEmbed] });
            }
        }
        
    } catch (error) {
        console.error('خطأ في تحديث التحديات:', error);
    }
}
