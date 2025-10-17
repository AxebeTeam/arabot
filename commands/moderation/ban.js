const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: {
        name: 'ban',
        description: 'حظر عضو من الخادم',
        usage: 'ban <@عضو> [مدة] [سبب]',
        category: 'إدارة'
    },
    aliases: ['حظر', 'احظر', 'بان'],
    cooldown: 3,
    async execute(message, args, client) {
        // التحقق من الصلاحيات
        if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ ليس لديك صلاحية')
                .setDescription('تحتاج إلى صلاحية **حظر الأعضاء** لاستخدام هذا الأمر')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من صلاحيات البوت
        if (!message.guild.members.me.permissions.has(PermissionFlagsBits.BanMembers)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ البوت لا يملك صلاحية')
                .setDescription('البوت يحتاج إلى صلاحية **حظر الأعضاء**')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من وجود العضو المحدد
        const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]);
        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ عضو غير محدد')
                .setDescription('يرجى تحديد العضو المراد حظره\n**الاستخدام:** `!ban @عضو [مدة] [سبب]`')
                .addFields({
                    name: '📝 أمثلة',
                    value: '`!ban @user` - حظر دائم\n`!ban @user 7d سبب` - حظر لمدة 7 أيام\n`!ban @user 1h سبام` - حظر لمدة ساعة'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const targetMember = message.guild.members.cache.get(targetUser.id);
        
        // التحقق من عدم إمكانية حظر النفس
        if (targetUser.id === message.author.id) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن حظر نفسك')
                .setDescription('لا يمكنك حظر نفسك من الخادم!')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من عدم إمكانية حظر البوت
        if (targetUser.id === client.user.id) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن حظر البوت')
                .setDescription('لا يمكنك حظري من الخادم! 😄')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من الرتبة إذا كان العضو في الخادم
        if (targetMember) {
            if (targetMember.roles.highest.position >= message.member.roles.highest.position) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ رتبة أعلى')
                    .setDescription('لا يمكنك حظر عضو له رتبة أعلى أو مساوية لرتبتك')
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            if (!targetMember.bannable) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ لا يمكن حظر العضو')
                    .setDescription('لا يمكنني حظر هذا العضو (ربما له رتبة أعلى مني)')
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
        }
        
        // تحليل المدة والسبب
        let duration = null;
        let reason = 'لم يتم تحديد سبب';
        
        if (args.length > 1) {
            const durationArg = args[1];
            const parsedDuration = parseDuration(durationArg);
            
            if (parsedDuration) {
                duration = parsedDuration;
                reason = args.slice(2).join(' ') || 'لم يتم تحديد سبب';
            } else {
                reason = args.slice(1).join(' ');
            }
        }
        
        try {
            // التحقق من وجود حظر سابق
            const existingBan = await message.guild.bans.fetch(targetUser.id).catch(() => null);
            if (existingBan) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ العضو محظور مسبقاً')
                    .setDescription('هذا العضو محظور من الخادم بالفعل')
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            // إرسال رسالة للعضو المحظور
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('🔨 تم حظرك من الخادم')
                    .setDescription(`تم حظرك من خادم **${message.guild.name}**`)
                    .addFields(
                        { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                        { name: '📝 السبب', value: reason, inline: true },
                        { name: '⏰ المدة', value: duration ? formatDuration(duration) : 'دائم', inline: true },
                        { name: '📅 التاريخ', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
                    )
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                // تجاهل الخطأ إذا لم يتمكن من إرسال رسالة خاصة
            }
            
            // حظر العضو
            await message.guild.members.ban(targetUser, { 
                reason: `${reason} | بواسطة: ${message.author.tag}`,
                deleteMessageDays: 1 
            });
            
            // رسالة التأكيد
            const successEmbed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('✅ تم حظر العضو بنجاح')
                .setDescription(`تم حظر **${targetUser.tag}** من الخادم`)
                .addFields(
                    { name: '👮 المشرف', value: `${message.author.tag}`, inline: true },
                    { name: '📝 السبب', value: reason, inline: true },
                    { name: '⏰ المدة', value: duration ? formatDuration(duration) : 'دائم', inline: true },
                    { name: '🆔 معرف العضو', value: `${targetUser.id}`, inline: true }
                )
                .setThumbnail(targetUser.displayAvatarURL())
                .setFooter({ text: `تم الحظر بواسطة ${message.author.tag}` })
                .setTimestamp();
            
            await message.reply({ embeds: [successEmbed] });
            
            // إذا كان الحظر مؤقت، جدولة إلغاء الحظر
            if (duration) {
                setTimeout(async () => {
                    try {
                        await message.guild.members.unban(targetUser.id, 'انتهت مدة الحظر المؤقت');
                        
                        // إرسال إشعار بإلغاء الحظر
                        const unbanEmbed = new EmbedBuilder()
                            .setColor('#00FF00')
                            .setTitle('🔓 تم إلغاء الحظر تلقائياً')
                            .setDescription(`تم إلغاء حظر **${targetUser.tag}** تلقائياً بعد انتهاء المدة المحددة`)
                            .setTimestamp();
                        
                        message.channel.send({ embeds: [unbanEmbed] });
                    } catch (error) {
                        console.error('خطأ في إلغاء الحظر التلقائي:', error);
                    }
                }, duration);
            }
            
        } catch (error) {
            console.error('خطأ في حظر العضو:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في حظر العضو')
                .setDescription('حدث خطأ أثناء محاولة حظر العضو')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};

function parseDuration(duration) {
    const regex = /^(\d+)([smhdw])$/i;
    const match = duration.match(regex);
    
    if (!match) return null;
    
    const value = parseInt(match[1]);
    const unit = match[2].toLowerCase();
    
    const multipliers = {
        's': 1000,
        'm': 60 * 1000,
        'h': 60 * 60 * 1000,
        'd': 24 * 60 * 60 * 1000,
        'w': 7 * 24 * 60 * 60 * 1000
    };
    
    return value * multipliers[unit];
}

function formatDuration(duration) {
    const seconds = Math.floor(duration / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const weeks = Math.floor(days / 7);
    
    if (weeks > 0) return `${weeks} أسبوع`;
    if (days > 0) return `${days} يوم`;
    if (hours > 0) return `${hours} ساعة`;
    if (minutes > 0) return `${minutes} دقيقة`;
    return `${seconds} ثانية`;
}
