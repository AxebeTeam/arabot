const { EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'coinflip',
        description: 'رمي عملة معدنية',
        usage: 'coinflip',
        category: 'ترفيه'
    },
    aliases: ['عملة', 'صورة_كتابة', 'flip'],
    cooldown: 2,
    async execute(message, args, client) {
        const results = ['صورة', 'كتابة'];
        const result = results[Math.floor(Math.random() * results.length)];
        
        // تحديد الإيموجي والوصف
        const isHeads = result === 'صورة';
        const emoji = isHeads ? '🪙' : '💰';
        const color = isHeads ? '#FFD700' : '#C0C0C0';
        const description = isHeads ? 'العملة سقطت على الصورة!' : 'العملة سقطت على الكتابة!';
        
        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle(`${emoji} رمي العملة`)
            .setDescription(description)
            .addFields({
                name: '🎯 النتيجة',
                value: `**${result}**`,
                inline: true
            })
            .setFooter({ text: `رمي بواسطة ${message.author.tag}` })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    },
};
