const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const Challenge = require('../../models/Challenge');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'challenges',
        description: 'عرض التحديات المتاحة والحالية',
        usage: 'challenges [نوع]',
        category: 'تحديات'
    },
    aliases: ['تحديات', 'تحدي', 'challenge'],
    cooldown: 3,
    async execute(message, args, client) {
        try {
            // البحث عن المستخدم
            let userData = await User.findOne({ userId: message.author.id });
            if (!userData) {
                userData = new User({
                    userId: message.author.id,
                    username: message.author.username
                });
                await userData.save();
            }
            
            // تحديث الإحصائيات اليومية إذا لزم الأمر
            await updateDailyStats(userData);
            
            const filterType = args[0]?.toLowerCase();
            let query = { isActive: true };
            
            // تطبيق فلتر النوع إذا تم تحديده
            if (filterType && ['daily', 'weekly', 'monthly', 'special'].includes(filterType)) {
                query.type = filterType;
            }
            
            // الحصول على التحديات النشطة
            const challenges = await Challenge.find(query).sort({ difficulty: 1, reward: -1 });
            
            if (challenges.length === 0) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('📋 لا توجد تحديات')
                    .setDescription('لا توجد تحديات متاحة حالياً')
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            // تجميع التحديات حسب النوع
            const challengesByType = {
                daily: challenges.filter(c => c.type === 'daily'),
                weekly: challenges.filter(c => c.type === 'weekly'),
                monthly: challenges.filter(c => c.type === 'monthly'),
                special: challenges.filter(c => c.type === 'special')
            };
            
            // إنشاء الـ embed الرئيسي
            const embed = new EmbedBuilder()
                .setColor('#FFD700')
                .setTitle('🏆 التحديات المتاحة')
                .setDescription('اختر نوع التحديات التي تريد عرضها')
                .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            
            // إضافة ملخص التحديات
            const summary = [];
            if (challengesByType.daily.length > 0) summary.push(`📅 يومية: ${challengesByType.daily.length}`);
            if (challengesByType.weekly.length > 0) summary.push(`📆 أسبوعية: ${challengesByType.weekly.length}`);
            if (challengesByType.monthly.length > 0) summary.push(`📊 شهرية: ${challengesByType.monthly.length}`);
            if (challengesByType.special.length > 0) summary.push(`⭐ خاصة: ${challengesByType.special.length}`);
            
            embed.addFields({
                name: '📊 ملخص التحديات',
                value: summary.join('\n') || 'لا توجد تحديات',
                inline: false
            });
            
            // إضافة التحديات الحالية للمستخدم
            const userCurrentChallenges = userData.challenges?.current || [];
            if (userCurrentChallenges.length > 0) {
                const currentChallengesText = [];
                for (const userChallenge of userCurrentChallenges) {
                    const challenge = challenges.find(c => c.challengeId === userChallenge.challengeId);
                    if (challenge) {
                        const progressPercent = Math.min((userChallenge.progress / challenge.target) * 100, 100);
                        currentChallengesText.push(`**${challenge.title}** - ${progressPercent.toFixed(1)}%`);
                    }
                }
                
                if (currentChallengesText.length > 0) {
                    embed.addFields({
                        name: '🎯 تحدياتك الحالية',
                        value: currentChallengesText.join('\n'),
                        inline: false
                    });
                }
            }
            
            // إنشاء قائمة الاختيار
            const selectMenu = new StringSelectMenuBuilder()
                .setCustomId('challenge_type')
                .setPlaceholder('اختر نوع التحديات')
                .addOptions([
                    {
                        label: 'التحديات اليومية',
                        description: `${challengesByType.daily.length} تحدي متاح`,
                        value: 'daily',
                        emoji: '📅'
                    },
                    {
                        label: 'التحديات الأسبوعية',
                        description: `${challengesByType.weekly.length} تحدي متاح`,
                        value: 'weekly',
                        emoji: '📆'
                    },
                    {
                        label: 'التحديات الشهرية',
                        description: `${challengesByType.monthly.length} تحدي متاح`,
                        value: 'monthly',
                        emoji: '📊'
                    },
                    {
                        label: 'التحديات الخاصة',
                        description: `${challengesByType.special.length} تحدي متاح`,
                        value: 'special',
                        emoji: '⭐'
                    }
                ]);
            
            const row = new ActionRowBuilder().addComponents(selectMenu);
            
            const reply = await message.reply({ 
                embeds: [embed], 
                components: [row] 
            });
            
            // معالج التفاعل مع القائمة
            const collector = reply.createMessageComponentCollector({ 
                time: 60000 
            });
            
            collector.on('collect', async interaction => {
                if (interaction.user.id !== message.author.id) {
                    return interaction.reply({ 
                        content: 'هذه القائمة ليست لك!', 
                        ephemeral: true 
                    });
                }
                
                const selectedType = interaction.values[0];
                const selectedChallenges = challengesByType[selectedType];
                
                const typeEmbed = await createChallengeTypeEmbed(selectedType, selectedChallenges, userData);
                await interaction.update({ embeds: [typeEmbed] });
            });
            
            collector.on('end', () => {
                const disabledRow = new ActionRowBuilder()
                    .addComponents(selectMenu.setDisabled(true));
                reply.edit({ components: [disabledRow] }).catch(() => {});
            });
            
        } catch (error) {
            console.error('خطأ في عرض التحديات:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ خطأ في عرض التحديات')
                .setDescription('حدث خطأ أثناء محاولة عرض التحديات')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};

async function createChallengeTypeEmbed(type, challenges, userData) {
    const typeNames = {
        daily: 'اليومية 📅',
        weekly: 'الأسبوعية 📆', 
        monthly: 'الشهرية 📊',
        special: 'الخاصة ⭐'
    };
    
    const embed = new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle(`🏆 التحديات ${typeNames[type]}`)
        .setDescription(`عرض جميع التحديات ${typeNames[type].toLowerCase()}`)
        .setTimestamp();
    
    if (challenges.length === 0) {
        embed.addFields({
            name: '❌ لا توجد تحديات',
            value: `لا توجد تحديات ${typeNames[type].toLowerCase()} متاحة حالياً`,
            inline: false
        });
        return embed;
    }
    
    // عرض التحديات
    for (let i = 0; i < Math.min(challenges.length, 10); i++) {
        const challenge = challenges[i];
        
        // البحث عن تقدم المستخدم في هذا التحدي
        const userProgress = userData.challenges?.current?.find(c => c.challengeId === challenge.challengeId);
        const isCompleted = userData.challenges?.completed?.some(c => c.challengeId === challenge.challengeId);
        
        let progressText = 'لم يبدأ بعد';
        if (isCompleted) {
            progressText = '✅ مكتمل';
        } else if (userProgress) {
            const progressPercent = Math.min((userProgress.progress / challenge.target) * 100, 100);
            progressText = `${userProgress.progress}/${challenge.target} (${progressPercent.toFixed(1)}%)`;
        }
        
        const difficultyEmojis = {
            easy: '🟢',
            medium: '🟡', 
            hard: '🔴',
            legendary: '🟣'
        };
        
        embed.addFields({
            name: `${difficultyEmojis[challenge.difficulty]} ${challenge.title}`,
            value: [
                `**الوصف:** ${challenge.description}`,
                `**الهدف:** ${challenge.target.toLocaleString()}`,
                `**الجائزة:** ${challenge.reward.money.toLocaleString()} كرزة`,
                `**التقدم:** ${progressText}`
            ].join('\n'),
            inline: false
        });
    }
    
    if (challenges.length > 10) {
        embed.setFooter({ text: `عرض أول 10 تحديات من أصل ${challenges.length}` });
    }
    
    return embed;
}

async function updateDailyStats(userData) {
    const now = new Date();
    const lastReset = userData.challenges?.dailyStats?.lastReset || new Date(0);
    
    // إعادة تعيين الإحصائيات اليومية إذا مر يوم جديد
    if (now.toDateString() !== lastReset.toDateString()) {
        if (!userData.challenges) userData.challenges = {};
        if (!userData.challenges.dailyStats) userData.challenges.dailyStats = {};
        
        userData.challenges.dailyStats = {
            messagesCount: 0,
            commandsUsed: 0,
            gamblingWins: 0,
            investmentsMade: 0,
            lastReset: now
        };
        
        await userData.save();
    }
}
