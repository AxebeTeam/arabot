const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'leaderboard',
        description: 'عرض لوحة المتصدرين في الخادم',
        usage: 'leaderboard [عدد]',
        category: 'تسوية'
    },
    aliases: ['متصدرين', 'top', 'lb'],
    cooldown: 5,
    async execute(message, args, client) {
        const limit = Math.min(parseInt(args[0]) || 10, 20);
        
        try {
            // الحصول على جميع المستخدمين في الخادم مرتبين حسب XP
            const users = await User.find({
                'serverLevels.guildId': message.guild.id
            });
            
            // ترتيب المستخدمين حسب XP
            const sortedUsers = users
                .map(user => {
                    const serverLevel = user.serverLevels.find(sl => sl.guildId === message.guild.id);
                    return {
                        userId: user.userId,
                        username: user.username,
                        xp: serverLevel ? serverLevel.xp : 0,
                        level: serverLevel ? serverLevel.level : 1
                    };
                })
                .sort((a, b) => b.xp - a.xp)
                .slice(0, limit);
            
            if (sortedUsers.length === 0) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('📊 لوحة المتصدرين')
                    .setDescription('لا توجد بيانات متاحة للعرض')
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            const embed = new EmbedBuilder()
                .setColor('#FFD700')
                .setTitle('🏆 لوحة المتصدرين')
                .setDescription(`أفضل ${sortedUsers.length} أعضاء في **${message.guild.name}**`)
                .setThumbnail(message.guild.iconURL())
                .setTimestamp();
            
            let leaderboardText = '';
            
            for (let i = 0; i < sortedUsers.length; i++) {
                const user = sortedUsers[i];
                const discordUser = client.users.cache.get(user.userId);
                const username = discordUser ? discordUser.username : user.username;
                
                // تحديد الإيموجي حسب الترتيب
                let rankEmoji = `**${i + 1}.**`;
                if (i === 0) rankEmoji = '🥇';
                else if (i === 1) rankEmoji = '🥈';
                else if (i === 2) rankEmoji = '🥉';
                
                leaderboardText += `${rankEmoji} **${username}**\n`;
                leaderboardText += `   ⭐ المستوى: **${user.level}** | 💎 XP: **${user.xp.toLocaleString()}**\n\n`;
            }
            
            embed.setDescription(`أفضل ${sortedUsers.length} أعضاء في **${message.guild.name}**\n\n${leaderboardText}`);
            
            // إضافة معلومات إضافية
            const totalUsers = users.length;
            const userRank = sortedUsers.findIndex(u => u.userId === message.author.id) + 1;
            
            if (userRank > 0) {
                embed.addFields({
                    name: '📍 ترتيبك',
                    value: `أنت في المرتبة **#${userRank}** من أصل **${totalUsers}** عضو`,
                    inline: false
                });
            }
            
            embed.setFooter({ 
                text: `طلب من ${message.author.tag} • صفحة 1`, 
                iconURL: message.author.displayAvatarURL() 
            });
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في لوحة المتصدرين:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ خطأ في لوحة المتصدرين')
                .setDescription('حدث خطأ أثناء محاولة عرض لوحة المتصدرين')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
