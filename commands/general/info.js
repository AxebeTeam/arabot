const { EmbedBuilder, version: djsVersion } = require('discord.js');
const { version: nodeVersion } = process;
const os = require('os');

module.exports = {
    data: {
        name: 'info',
        description: 'يعرض معلومات مفصلة عن البوت',
        usage: 'info',
        category: 'عام'
    },
    aliases: ['معلومات', 'about', 'stats'],
    cooldown: 5,
    async execute(message, args, client) {
        const uptime = client.uptime;
        const uptimeString = formatUptime(uptime);
        
        const embed = new EmbedBuilder()
            .setColor(client.config.bot.color)
            .setTitle('🍒 معلومات بوت كرز')
            .setDescription('أفضل بوت ديسكورد عربي مع ميزات متقدمة وواجهة سهلة الاستخدام')
            .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
            .addFields(
                {
                    name: '📊 إحصائيات البوت',
                    value: [
                        `**الخوادم:** \`${client.guilds.cache.size.toLocaleString()}\``,
                        `**المستخدمين:** \`${client.users.cache.size.toLocaleString()}\``,
                        `**القنوات:** \`${client.channels.cache.size.toLocaleString()}\``,
                        `**الأوامر:** \`${client.commands.size}\``
                    ].join('\n'),
                    inline: true
                },
                {
                    name: '⚙️ معلومات تقنية',
                    value: [
                        `**Discord.js:** \`v${djsVersion}\``,
                        `**Node.js:** \`${nodeVersion}\``,
                        `**المنصة:** \`${os.platform()}\``,
                        `**الذاكرة:** \`${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB\``
                    ].join('\n'),
                    inline: true
                },
                {
                    name: '🕐 معلومات التشغيل',
                    value: [
                        `**مدة التشغيل:** \`${uptimeString}\``,
                        `**تم التشغيل:** <t:${Math.floor((Date.now() - uptime) / 1000)}:R>`,
                        `**زمن الاستجابة:** \`${client.ws.ping}ms\``
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '👑 المطور',
                    value: [
                        `**الاسم:** Darya`,
                        `**الإصدار:** \`v${client.config.bot.version}\``,
                        `**اللغة:** العربية 🇸🇦`
                    ].join('\n'),
                    inline: true
                },
                {
                    name: '🔗 روابط مفيدة',
                    value: [
                        `[دعوة البوت](https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot)`,
                        `[خادم الدعم](${client.config.bot.support_server})`,
                        `[التقييم](https://top.gg/bot/${client.user.id})`
                    ].join('\n'),
                    inline: true
                }
            )
            .setFooter({ 
                text: `طلب من ${message.author.tag} • كرز © 2024`, 
                iconURL: message.author.displayAvatarURL() 
            })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    },
};

function formatUptime(uptime) {
    const seconds = Math.floor((uptime / 1000) % 60);
    const minutes = Math.floor((uptime / (1000 * 60)) % 60);
    const hours = Math.floor((uptime / (1000 * 60 * 60)) % 24);
    const days = Math.floor(uptime / (1000 * 60 * 60 * 24));
    
    const parts = [];
    if (days > 0) parts.push(`${days} يوم`);
    if (hours > 0) parts.push(`${hours} ساعة`);
    if (minutes > 0) parts.push(`${minutes} دقيقة`);
    if (seconds > 0) parts.push(`${seconds} ثانية`);
    
    return parts.join(', ') || '0 ثانية';
}
