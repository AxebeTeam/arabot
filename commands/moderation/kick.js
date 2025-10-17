const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: {
        name: 'kick',
        description: 'طرد عضو من الخادم',
        usage: 'kick <@عضو> [سبب]',
        category: 'إدارة'
    },
    aliases: ['طرد', 'اطرد'],
    cooldown: 3,
    async execute(message, args, client) {
        // التحقق من الصلاحيات
        if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ ليس لديك صلاحية')
                .setDescription('تحتاج إلى صلاحية **طرد الأعضاء** لاستخدام هذا الأمر')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من صلاحيات البوت
        if (!message.guild.members.me.permissions.has(PermissionFlagsBits.KickMembers)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ البوت لا يملك صلاحية')
                .setDescription('البوت يحتاج إلى صلاحية **طرد الأعضاء**')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من وجود العضو المحدد
        const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]);
        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ عضو غير محدد')
                .setDescription('يرجى تحديد العضو المراد طرده\n**الاستخدام:** `!kick @عضو [سبب]`')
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
        
        // التحقق من عدم إمكانية طرد النفس
        if (targetUser.id === message.author.id) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن طرد نفسك')
                .setDescription('لا يمكنك طرد نفسك من الخادم!')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من عدم إمكانية طرد البوت
        if (targetUser.id === client.user.id) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن طرد البوت')
                .setDescription('لا يمكنك طردي من الخادم! 😄')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من الرتبة
        if (targetMember.roles.highest.position >= message.member.roles.highest.position) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ رتبة أعلى')
                .setDescription('لا يمكنك طرد عضو له رتبة أعلى أو مساوية لرتبتك')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من إمكانية البوت طرد العضو
        if (!targetMember.kickable) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن طرد العضو')
                .setDescription('لا يمكنني طرد هذا العضو (ربما له رتبة أعلى مني)')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const reason = args.slice(1).join(' ') || 'لم يتم تحديد سبب';
        
        try {
            // إرسال رسالة للعضو المطرود
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('🦶 تم طردك من الخادم')
                    .setDescription(`تم طردك من خادم **${message.guild.name}**`)
                    .addFields(
                        { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                        { name: '📝 السبب', value: reason, inline: true },
                        { name: '📅 التاريخ', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
                    )
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                // تجاهل الخطأ إذا لم يتمكن من إرسال رسالة خاصة
            }
            
            // طرد العضو
            await targetMember.kick(reason);
            
            // رسالة التأكيد
            const successEmbed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('✅ تم طرد العضو بنجاح')
                .setDescription(`تم طرد **${targetUser.tag}** من الخادم`)
                .addFields(
                    { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                    { name: '📝 السبب', value: reason, inline: true },
                    { name: '🆔 معرف العضو', value: `${targetUser.id}`, inline: true }
                )
                .setThumbnail(targetUser.displayAvatarURL())
                .setFooter({ text: `تم الطرد بواسطة ${message.author.tag}` })
                .setTimestamp();
            
            await message.reply({ embeds: [successEmbed] });
            
            // تسجيل في قناة السجلات إذا كانت موجودة
            // يمكن إضافة هذه الميزة لاحقاً
            
        } catch (error) {
            console.error('خطأ في طرد العضو:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في طرد العضو')
                .setDescription('حدث خطأ أثناء محاولة طرد العضو')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
