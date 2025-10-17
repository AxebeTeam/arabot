const { Events, EmbedBuilder } = require('discord.js');
const GuildSettings = require('../models/GuildSettings');

module.exports = {
    name: Events.GuildMemberRemove,
    async execute(member) {
        try {
            const guildSettings = await GuildSettings.findOne({ guildId: member.guild.id });
            
            if (!guildSettings || !guildSettings.goodbyeEnabled) return;
            
            const goodbyeChannel = member.guild.channels.cache.get(guildSettings.goodbyeChannelId);
            if (!goodbyeChannel) return;
            
            const goodbyeEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('👋 وداعاً!')
                .setDescription(`وداعاً **${member.user.tag}**! نتمنى لك التوفيق`)
                .addFields(
                    { name: '👤 العضو', value: `${member.user.tag}`, inline: true },
                    { name: '📅 تاريخ المغادرة', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
                    { name: '📊 عدد الأعضاء الحالي', value: `${member.guild.memberCount}`, inline: true }
                )
                .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: `ID: ${member.user.id}` })
                .setTimestamp();
            
            if (guildSettings.goodbyeMessage) {
                const customMessage = guildSettings.goodbyeMessage
                    .replace('{user}', member.user.tag)
                    .replace('{username}', member.user.username)
                    .replace('{server}', member.guild.name)
                    .replace('{membercount}', member.guild.memberCount);
                
                goodbyeEmbed.setDescription(customMessage);
            }
            
            await goodbyeChannel.send({ embeds: [goodbyeEmbed] });
            
        } catch (error) {
            console.error('خطأ في نظام الوداع:', error);
        }
    },
};
