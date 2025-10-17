const { EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'ping',
        description: 'يعرض زمن استجابة البوت',
        usage: 'ping',
        category: 'عام'
    },
    aliases: ['بينغ', 'استجابة'],
    cooldown: 3,
    async execute(message, args, client) {
        const sent = await message.reply('🏓 جاري قياس زمن الاستجابة...');
        
        const embed = new EmbedBuilder()
            .setColor(client.config.bot.color)
            .setTitle('🏓 Pong!')
            .addFields(
                { 
                    name: '📡 زمن استجابة البوت', 
                    value: `\`${sent.createdTimestamp - message.createdTimestamp}ms\``, 
                    inline: true 
                },
                { 
                    name: '💓 زمن استجابة API', 
                    value: `\`${Math.round(client.ws.ping)}ms\``, 
                    inline: true 
                },
                {
                    name: '⏱️ مدة التشغيل',
                    value: `\`${Math.floor(client.uptime / 1000 / 60)} دقيقة\``,
                    inline: true
                }
            )
            .setFooter({ 
                text: `طلب من ${message.author.tag}`, 
                iconURL: message.author.displayAvatarURL() 
            })
            .setTimestamp();
        
        await sent.edit({ content: null, embeds: [embed] });
    },
};
