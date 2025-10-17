const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'level',
        description: 'عرض مستواك أو مستوى عضو آخر',
        usage: 'level [@عضو]',
        category: 'تسوية'
    },
    aliases: ['مستوى', 'لفل', 'rank'],
    cooldown: 3,
    async execute(message, args, client) {
        const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]) || message.author;
        
        try {
            let userData = await User.findOne({ userId: targetUser.id });
            if (!userData) {
                userData = new User({
                    userId: targetUser.id,
                    username: targetUser.username
                });
                await userData.save();
            }
            
            // البحث عن بيانات الخادم الحالي
            let serverLevel = userData.serverLevels.find(sl => sl.guildId === message.guild.id);
            if (!serverLevel) {
                serverLevel = {
                    guildId: message.guild.id,
                    xp: 0,
                    level: 1
                };
            }
            
            // حساب XP المطلوب للمستوى التالي
            const currentLevelXp = Math.pow(serverLevel.level / 0.1, 2);
            const nextLevelXp = Math.pow((serverLevel.level + 1) / 0.1, 2);
            const xpNeeded = Math.floor(nextLevelXp - serverLevel.xp);
            
            // حساب الترتيب في الخادم
            const allUsers = await User.find({
                'serverLevels.guildId': message.guild.id
            }).sort({ 'serverLevels.xp': -1 });
            
            let rank = 1;
            for (let i = 0; i < allUsers.length; i++) {
                const userServerLevel = allUsers[i].serverLevels.find(sl => sl.guildId === message.guild.id);
                if (allUsers[i].userId === targetUser.id) {
                    rank = i + 1;
                    break;
                }
            }
            
            // تحديد لون المستوى
            let color = '#FFD700';
            if (serverLevel.level >= 50) color = '#FF0000';
            else if (serverLevel.level >= 30) color = '#FF6B00';
            else if (serverLevel.level >= 20) color = '#00FF00';
            else if (serverLevel.level >= 10) color = '#0099FF';
            
            const embed = new EmbedBuilder()
                .setColor(color)
                .setTitle(`📊 مستوى ${targetUser.username}`)
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .addFields(
                    {
                        name: '⭐ المستوى الحالي',
                        value: `**${serverLevel.level}**`,
                        inline: true
                    },
                    {
                        name: '💎 إجمالي XP',
                        value: `${serverLevel.xp.toLocaleString()}`,
                        inline: true
                    },
                    {
                        name: '🏆 الترتيب في الخادم',
                        value: `#${rank}`,
                        inline: true
                    },
                    {
                        name: '📈 التقدم للمستوى التالي',
                        value: `${xpNeeded > 0 ? `${xpNeeded.toLocaleString()} XP متبقي` : 'جاهز للمستوى التالي!'}`,
                        inline: false
                    }
                )
                .setFooter({ 
                    text: `${message.guild.name} • طلب من ${message.author.tag}`, 
                    iconURL: message.guild.iconURL() 
                })
                .setTimestamp();
            
            // إضافة شريط التقدم
            const progressBarLength = 20;
            const currentProgress = serverLevel.xp - currentLevelXp;
            const totalProgress = nextLevelXp - currentLevelXp;
            const progressPercentage = Math.min(currentProgress / totalProgress, 1);
            const filledBars = Math.floor(progressPercentage * progressBarLength);
            const emptyBars = progressBarLength - filledBars;
            
            const progressBar = '█'.repeat(filledBars) + '░'.repeat(emptyBars);
            embed.addFields({
                name: '📊 شريط التقدم',
                value: `\`${progressBar}\` ${Math.floor(progressPercentage * 100)}%`,
                inline: false
            });
            
            // إضافة معلومات إضافية للمستويات العالية
            if (serverLevel.level >= 10) {
                embed.addFields({
                    name: '🎖️ إنجازات المستوى',
                    value: getLevelBadges(serverLevel.level),
                    inline: false
                });
            }
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في عرض المستوى:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ خطأ في عرض المستوى')
                .setDescription('حدث خطأ أثناء محاولة عرض المستوى')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};

function getLevelBadges(level) {
    const badges = [];
    
    if (level >= 10) badges.push('🥉 مبتدئ متقدم');
    if (level >= 20) badges.push('🥈 خبير');
    if (level >= 30) badges.push('🥇 محترف');
    if (level >= 40) badges.push('💎 أسطورة');
    if (level >= 50) badges.push('👑 إمبراطور');
    if (level >= 75) badges.push('🌟 نجم الخادم');
    if (level >= 100) badges.push('🔥 لا يُقهر');
    
    return badges.length > 0 ? badges.join('\n') : 'لا توجد شارات بعد';
}
