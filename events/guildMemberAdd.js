const { Events, EmbedBuilder } = require('discord.js');
const GuildSettings = require('../models/GuildSettings');

module.exports = {
    name: Events.GuildMemberAdd,
    async execute(member) {
        try {
            const guildSettings = await GuildSettings.findOne({ guildId: member.guild.id });
            
            if (!guildSettings || !guildSettings.welcomeEnabled) return;
            
            const welcomeChannel = member.guild.channels.cache.get(guildSettings.welcomeChannelId);
            if (!welcomeChannel) return;
            
            const welcomeEmbed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('🎉 مرحباً بك!')
                .setDescription(`مرحباً ${member}! أهلاً وسهلاً بك في **${member.guild.name}**`)
                .addFields(
                    { name: '👤 العضو', value: `${member.user.tag}`, inline: true },
                    { name: '📅 تاريخ الانضمام', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
                    { name: '📊 رقم العضو', value: `#${member.guild.memberCount}`, inline: true }
                )
                .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: `ID: ${member.user.id}` })
                .setTimestamp();
            
            if (guildSettings.welcomeMessage) {
                const customMessage = guildSettings.welcomeMessage
                    .replace('{user}', `${member}`)
                    .replace('{username}', member.user.username)
                    .replace('{server}', member.guild.name)
                    .replace('{membercount}', member.guild.memberCount);
                
                welcomeEmbed.setDescription(customMessage);
            }
            
            await welcomeChannel.send({ embeds: [welcomeEmbed] });
            
            // إضافة رول تلقائي إذا كان مفعل
            if (guildSettings.autoRoleId) {
                const autoRole = member.guild.roles.cache.get(guildSettings.autoRoleId);
                if (autoRole && member.guild.members.me.permissions.has('ManageRoles')) {
                    await member.roles.add(autoRole);
                }
            }
            
        } catch (error) {
            console.error('خطأ في نظام الترحيب:', error);
        }
    },
};
