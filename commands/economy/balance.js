const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'balance',
        description: 'عرض رصيدك أو رصيد عضو آخر',
        usage: 'balance [@عضو]',
        category: 'اقتصاد'
    },
    aliases: ['رصيد', 'bal', 'money'],
    cooldown: 3,
    async execute(message, args, client) {
        const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]) || message.author;
        
        try {
            // البحث عن المستخدم في قاعدة البيانات أو إنشاؤه
            let userData = await User.findOne({ userId: targetUser.id });
            
            if (!userData) {
                userData = new User({
                    userId: targetUser.id,
                    username: targetUser.username,
                    balance: 0,
                    bank: 0
                });
                await userData.save();
            }
            
            const totalMoney = userData.balance + userData.bank;
            
            const embed = new EmbedBuilder()
                .setColor(client.config.bot.color)
                .setTitle(`💰 رصيد ${targetUser.username}`)
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .addFields(
                    {
                        name: '💵 النقود في الجيب',
                        value: `\`${userData.balance.toLocaleString()}\` كرزة`,
                        inline: true
                    },
                    {
                        name: '🏦 النقود في البنك',
                        value: `\`${userData.bank.toLocaleString()}\` كرزة`,
                        inline: true
                    },
                    {
                        name: '💎 إجمالي الثروة',
                        value: `\`${totalMoney.toLocaleString()}\` كرزة`,
                        inline: false
                    }
                )
                .setFooter({ 
                    text: `طلب من ${message.author.tag}`, 
                    iconURL: message.author.displayAvatarURL() 
                })
                .setTimestamp();
            
            // إضافة معلومات إضافية إذا كان المستخدم يعرض رصيده الخاص
            if (targetUser.id === message.author.id) {
                const lastDaily = userData.lastDaily;
                const nextDaily = lastDaily ? new Date(lastDaily.getTime() + 24 * 60 * 60 * 1000) : new Date();
                const canClaimDaily = !lastDaily || Date.now() >= nextDaily.getTime();
                
                embed.addFields({
                    name: '🎁 المكافأة اليومية',
                    value: canClaimDaily ? 
                        '✅ متاحة الآن! استخدم `!daily`' : 
                        `⏰ متاحة <t:${Math.floor(nextDaily.getTime() / 1000)}:R>`,
                    inline: false
                });
            }
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في عرض الرصيد:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ خطأ في عرض الرصيد')
                .setDescription('حدث خطأ أثناء محاولة عرض الرصيد')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
