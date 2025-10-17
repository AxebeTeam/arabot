const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Warning = require('../../models/Warning');

module.exports = {
    data: {
        name: 'warn',
        description: 'إعطاء تحذير لعضو',
        usage: 'warn <@عضو> <سبب>',
        category: 'إدارة'
    },
    aliases: ['تحذير', 'حذر'],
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
                .setDescription('يرجى تحديد العضو المراد تحذيره\n**الاستخدام:** `!warn @عضو سبب التحذير`')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const targetMember = message.guild.members.cache.get(targetUser.id);
        if (!targetMember) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ العضو غير موجود')
                .setDescription('هذا العضو غير موجود في الخادم')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من وجود سبب
        const reason = args.slice(1).join(' ');
        if (!reason) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ سبب مطلوب')
                .setDescription('يرجى تحديد سبب التحذير\n**الاستخدام:** `!warn @عضو سبب التحذير`')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من عدم إمكانية تحذير النفس
        if (targetUser.id === message.author.id) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن تحذير نفسك')
                .setDescription('لا يمكنك إعطاء تحذير لنفسك!')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من عدم إمكانية تحذير البوت
        if (targetUser.id === client.user.id) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن تحذير البوت')
                .setDescription('لا يمكنك إعطائي تحذير! 😄')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من الرتبة
        if (targetMember.roles.highest.position >= message.member.roles.highest.position) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ رتبة أعلى')
                .setDescription('لا يمكنك تحذير عضو له رتبة أعلى أو مساوية لرتبتك')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        try {
            // إنشاء التحذير في قاعدة البيانات
            const warning = new Warning({
                guildId: message.guild.id,
                userId: targetUser.id,
                moderatorId: message.author.id,
                reason: reason
            });
            
            await warning.save();
            
            // الحصول على عدد التحذيرات الحالية
            const warningCount = await Warning.countDocuments({
                guildId: message.guild.id,
                userId: targetUser.id,
                active: true
            });
            
            // إرسال رسالة للعضو المحذر
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('⚠️ تم إعطاؤك تحذير')
                    .setDescription(`تم إعطاؤك تحذير في خادم **${message.guild.name}**`)
                    .addFields(
                        { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                        { name: '📝 السبب', value: reason, inline: true },
                        { name: '📊 عدد التحذيرات', value: `${warningCount}/3`, inline: true },
                        { name: '📅 التاريخ', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
                    )
                    .setFooter({ text: 'تحذير: قد تتعرض للطرد أو الحظر عند الوصول لـ 3 تحذيرات' })
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                // تجاهل الخطأ إذا لم يتمكن من إرسال رسالة خاصة
            }
            
            // رسالة التأكيد
            const successEmbed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('⚠️ تم إعطاء التحذير بنجاح')
                .setDescription(`تم إعطاء تحذير لـ **${targetUser.tag}**`)
                .addFields(
                    { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                    { name: '📝 السبب', value: reason, inline: true },
                    { name: '📊 عدد التحذيرات', value: `${warningCount}/3`, inline: true },
                    { name: '🆔 معرف التحذير', value: `${warning._id}`, inline: false }
                )
                .setThumbnail(targetUser.displayAvatarURL())
                .setFooter({ text: `تم التحذير بواسطة ${message.author.tag}` })
                .setTimestamp();
            
            // التحقق من الوصول للحد الأقصى من التحذيرات
            if (warningCount >= 3) {
                successEmbed.addFields({
                    name: '🚨 تنبيه',
                    value: 'العضو وصل للحد الأقصى من التحذيرات (3/3). يُنصح باتخاذ إجراء إضافي.',
                    inline: false
                });
                
                // يمكن إضافة إجراء تلقائي هنا (طرد أو حظر مؤقت)
                // await targetMember.kick('تجاوز الحد الأقصى من التحذيرات');
            }
            
            await message.reply({ embeds: [successEmbed] });
            
        } catch (error) {
            console.error('خطأ في إعطاء التحذير:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في إعطاء التحذير')
                .setDescription('حدث خطأ أثناء محاولة إعطاء التحذير')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
