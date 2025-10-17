const { EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'dice',
        description: 'رمي النرد',
        usage: 'dice [عدد الأوجه]',
        category: 'ترفيه'
    },
    aliases: ['نرد', 'رمي', 'roll'],
    cooldown: 2,
    async execute(message, args, client) {
        const sides = parseInt(args[0]) || 6;
        
        // التحقق من صحة عدد الأوجه
        if (sides < 2 || sides > 100) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ عدد أوجه غير صحيح')
                .setDescription('يجب أن يكون عدد أوجه النرد بين 2 و 100')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const result = Math.floor(Math.random() * sides) + 1;
        
        // تحديد الإيموجي حسب النتيجة
        let emoji = '🎲';
        if (sides === 6) {
            const diceEmojis = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
            emoji = diceEmojis[result - 1];
        }
        
        // تحديد اللون حسب النتيجة
        let color = '#FFD700';
        if (result === 1) color = '#FF0000';
        else if (result === sides) color = '#00FF00';
        
        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle(`${emoji} رمي النرد`)
            .setDescription(`رميت نرداً بـ **${sides}** أوجه`)
            .addFields(
                {
                    name: '🎯 النتيجة',
                    value: `**${result}**`,
                    inline: true
                },
                {
                    name: '📊 المدى',
                    value: `1 - ${sides}`,
                    inline: true
                }
            )
            .setFooter({ text: `رمي بواسطة ${message.author.tag}` })
            .setTimestamp();
        
        // إضافة رسالة خاصة للنتائج المميزة
        if (result === 1) {
            embed.addFields({
                name: '💔 حظ سيء!',
                value: 'حصلت على أقل نتيجة ممكنة',
                inline: false
            });
        } else if (result === sides) {
            embed.addFields({
                name: '🎉 حظ رائع!',
                value: 'حصلت على أعلى نتيجة ممكنة!',
                inline: false
            });
        }
        
        await message.reply({ embeds: [embed] });
    },
};
