const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Warning = require('../../models/Warning');

module.exports = {
    data: {
        name: 'unwarn',
        description: 'إزالة تحذير من عضو',
        usage: 'unwarn <معرف التحذير> أو unwarn <@عضو> all',
        category: 'إدارة'
    },
    aliases: ['الغاء_تحذير', 'removewarn'],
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
        
        if (!args.length) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ معطيات مطلوبة')
                .setDescription('يرجى تحديد معرف التحذير أو العضو')
                .addFields({
                    name: '📝 الاستخدام',
                    value: '`!unwarn <معرف_التحذير>` - إزالة تحذير محدد\n`!unwarn @عضو all` - إزالة جميع تحذيرات العضو'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        try {
            // التحقق من نوع الأمر
            const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]);
            
            if (targetUser && args[1] === 'all') {
                // إزالة جميع التحذيرات للعضو
                const result = await Warning.updateMany(
                    {
                        guildId: message.guild.id,
                        userId: targetUser.id,
                        active: true
                    },
                    { active: false }
                );
                
                if (result.modifiedCount === 0) {
                    const embed = new EmbedBuilder()
                        .setColor('#FF0000')
                        .setTitle('❌ لا توجد تحذيرات')
                        .setDescription(`**${targetUser.tag}** لا يملك أي تحذيرات نشطة لإزالتها`)
                        .setTimestamp();
                    
                    return message.reply({ embeds: [embed] });
                }
                
                // إرسال إشعار للعضو
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#00FF00')
                        .setTitle('✅ تم إزالة تحذيراتك')
                        .setDescription(`تم إزالة جميع تحذيراتك في خادم **${message.guild.name}**`)
                        .addFields(
                            { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                            { name: '📊 عدد التحذيرات المزالة', value: `${result.modifiedCount}`, inline: true },
                            { name: '📅 التاريخ', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
                        )
                        .setTimestamp();
                    
                    await targetUser.send({ embeds: [dmEmbed] });
                } catch (error) {
                    // تجاهل الخطأ إذا لم يتمكن من إرسال رسالة خاصة
                }
                
                const successEmbed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('✅ تم إزالة جميع التحذيرات')
                    .setDescription(`تم إزالة جميع تحذيرات **${targetUser.tag}** بنجاح`)
                    .addFields(
                        { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                        { name: '📊 عدد التحذيرات المزالة', value: `${result.modifiedCount}`, inline: true }
                    )
                    .setThumbnail(targetUser.displayAvatarURL())
                    .setFooter({ text: `تم بواسطة ${message.author.tag}` })
                    .setTimestamp();
                
                await message.reply({ embeds: [successEmbed] });
                
            } else {
                // إزالة تحذير محدد بالمعرف
                const warningId = args[0];
                
                // التحقق من صحة معرف التحذير
                if (!warningId.match(/^[0-9a-fA-F]{24}$/)) {
                    const embed = new EmbedBuilder()
                        .setColor('#FF0000')
                        .setTitle('❌ معرف تحذير غير صحيح')
                        .setDescription('يرجى التأكد من صحة معرف التحذير')
                        .addFields({
                            name: '💡 نصيحة',
                            value: 'يمكنك الحصول على معرف التحذير من أمر `!warnings @عضو`'
                        })
                        .setTimestamp();
                    
                    return message.reply({ embeds: [embed] });
                }
                
                const warning = await Warning.findOneAndUpdate(
                    {
                        _id: warningId,
                        guildId: message.guild.id,
                        active: true
                    },
                    { active: false },
                    { new: true }
                );
                
                if (!warning) {
                    const embed = new EmbedBuilder()
                        .setColor('#FF0000')
                        .setTitle('❌ تحذير غير موجود')
                        .setDescription('لم يتم العثور على تحذير بهذا المعرف أو أنه تم إزالته مسبقاً')
                        .setTimestamp();
                    
                    return message.reply({ embeds: [embed] });
                }
                
                const warnedUser = client.users.cache.get(warning.userId);
                const moderator = client.users.cache.get(warning.moderatorId);
                
                // إرسال إشعار للعضو
                if (warnedUser) {
                    try {
                        const dmEmbed = new EmbedBuilder()
                            .setColor('#00FF00')
                            .setTitle('✅ تم إزالة تحذير')
                            .setDescription(`تم إزالة أحد تحذيراتك في خادم **${message.guild.name}**`)
                            .addFields(
                                { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                                { name: '📝 السبب الأصلي', value: warning.reason, inline: true },
                                { name: '📅 تاريخ الإزالة', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
                            )
                            .setTimestamp();
                        
                        await warnedUser.send({ embeds: [dmEmbed] });
                    } catch (error) {
                        // تجاهل الخطأ إذا لم يتمكن من إرسال رسالة خاصة
                    }
                }
                
                const successEmbed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('✅ تم إزالة التحذير بنجاح')
                    .setDescription('تم إزالة التحذير المحدد بنجاح')
                    .addFields(
                        { name: '👤 العضو', value: warnedUser ? warnedUser.tag : 'عضو غير معروف', inline: true },
                        { name: '👮 المشرف الأصلي', value: moderator ? moderator.tag : 'مشرف غير معروف', inline: true },
                        { name: '📝 السبب الأصلي', value: warning.reason, inline: false },
                        { name: '🆔 معرف التحذير', value: `\`${warning._id}\``, inline: true },
                        { name: '🗑️ تم الحذف بواسطة', value: `${message.author.tag}`, inline: true }
                    )
                    .setFooter({ text: `تم بواسطة ${message.author.tag}` })
                    .setTimestamp();
                
                await message.reply({ embeds: [successEmbed] });
            }
            
        } catch (error) {
            console.error('خطأ في إزالة التحذير:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في إزالة التحذير')
                .setDescription('حدث خطأ أثناء محاولة إزالة التحذير')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
