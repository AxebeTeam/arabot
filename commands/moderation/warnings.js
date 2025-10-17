const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Warning = require('../../models/Warning');

module.exports = {
    data: {
        name: 'warnings',
        description: 'عرض تحذيرات عضو',
        usage: 'warnings <@عضو>',
        category: 'إدارة'
    },
    aliases: ['تحذيرات', 'warns'],
    cooldown: 3,
    async execute(message, args, client) {
        // التحقق من الصلاحيات
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ ليس لديك صلاحية')
                .setDescription('تحتاج إلى صلاحية **إدارة الأعضاء** لاستخدام هذا الأمر')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من وجود العضو المحدد
        const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]);
        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ عضو غير محدد')
                .setDescription('يرجى تحديد العضو لعرض تحذيراته\n**الاستخدام:** `!warnings @عضو`')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        try {
            // الحصول على التحذيرات من قاعدة البيانات
            const warnings = await Warning.find({
                guildId: message.guild.id,
                userId: targetUser.id,
                active: true
            }).sort({ createdAt: -1 });
            
            if (warnings.length === 0) {
                const embed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('✅ لا توجد تحذيرات')
                    .setDescription(`**${targetUser.tag}** لا يملك أي تحذيرات نشطة`)
                    .setThumbnail(targetUser.displayAvatarURL())
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            // إنشاء embed لعرض التحذيرات
            const embed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle(`⚠️ تحذيرات ${targetUser.tag}`)
                .setDescription(`إجمالي التحذيرات النشطة: **${warnings.length}**`)
                .setThumbnail(targetUser.displayAvatarURL())
                .setFooter({ text: `معرف العضو: ${targetUser.id}` })
                .setTimestamp();
            
            // إضافة كل تحذير كحقل منفصل
            warnings.slice(0, 10).forEach((warning, index) => {
                const moderator = client.users.cache.get(warning.moderatorId);
                const moderatorName = moderator ? moderator.tag : 'مشرف غير معروف';
                
                embed.addFields({
                    name: `📝 تحذير #${index + 1}`,
                    value: [
                        `**السبب:** ${warning.reason}`,
                        `**المشرف:** ${moderatorName}`,
                        `**التاريخ:** <t:${Math.floor(warning.createdAt.getTime() / 1000)}:R>`,
                        `**المعرف:** \`${warning._id}\``
                    ].join('\n'),
                    inline: false
                });
            });
            
            if (warnings.length > 10) {
                embed.addFields({
                    name: '📋 ملاحظة',
                    value: `يتم عرض أحدث 10 تحذيرات فقط. إجمالي التحذيرات: ${warnings.length}`,
                    inline: false
                });
            }
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في عرض التحذيرات:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في عرض التحذيرات')
                .setDescription('حدث خطأ أثناء محاولة عرض التحذيرات')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
