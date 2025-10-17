const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'givemoney',
        description: '[مطور] إعطاء أموال لعضو معين',
        usage: 'givemoney <@عضو> <مبلغ>',
        category: 'مطور'
    },
    aliases: ['اعطي_فلوس', 'gm', 'addmoney'],
    cooldown: 0,
    async execute(message, args, client) {
        // التحقق من أن المستخدم هو المطور
        const ownerId = process.env.BOT_OWNER_ID || client.config.bot.owner;
        if (message.author.id !== ownerId) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ ليس لديك صلاحية')
                .setDescription('هذا الأمر مخصص للمطور فقط!')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من وجود العضو والمبلغ
        if (args.length < 2) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ معطيات مطلوبة')
                .setDescription('يرجى تحديد العضو والمبلغ')
                .addFields({
                    name: '📝 الاستخدام',
                    value: '`!givemoney @عضو مبلغ`\n`!givemoney @user 10000`'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]);
        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ عضو غير محدد')
                .setDescription('يرجى تحديد العضو المراد إعطاؤه الأموال')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const amount = parseInt(args[1]);
        if (!amount || isNaN(amount)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ غير صحيح')
                .setDescription('يرجى إدخال مبلغ صحيح')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من عدم إعطاء البوتات أموال
        if (targetUser.bot) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن إعطاء البوتات أموال')
                .setDescription('لا يمكن إعطاء البوتات أموال!')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        try {
            // البحث عن المستخدم أو إنشاؤه
            let userData = await User.findOne({ userId: targetUser.id });
            if (!userData) {
                userData = new User({
                    userId: targetUser.id,
                    username: targetUser.username
                });
            }
            
            const oldBalance = userData.balance;
            
            // إضافة أو خصم المبلغ
            userData.balance += amount;
            
            // التأكد من عدم النزول تحت الصفر
            if (userData.balance < 0) {
                userData.balance = 0;
            }
            
            await userData.save();
            
            // تحديد اللون والرسالة حسب نوع العملية
            const isPositive = amount > 0;
            const color = isPositive ? '#00FF00' : '#FF6B6B';
            const action = isPositive ? 'إضافة' : 'خصم';
            const emoji = isPositive ? '💰' : '💸';
            
            const embed = new EmbedBuilder()
                .setColor(color)
                .setTitle(`${emoji} تم ${action} الأموال بنجاح!`)
                .setDescription(`تم ${action} **${Math.abs(amount).toLocaleString()} كرزة** ${isPositive ? 'إلى' : 'من'} **${targetUser.tag}**`)
                .addFields(
                    {
                        name: '👤 العضو',
                        value: `${targetUser.tag}`,
                        inline: true
                    },
                    {
                        name: `${isPositive ? '➕' : '➖'} المبلغ`,
                        value: `${amount.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '💳 الرصيد السابق',
                        value: `${oldBalance.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '💰 الرصيد الجديد',
                        value: `${userData.balance.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '👨‍💻 المطور',
                        value: `${message.author.tag}`,
                        inline: true
                    },
                    {
                        name: '📅 التاريخ',
                        value: `<t:${Math.floor(Date.now() / 1000)}:F>`,
                        inline: true
                    }
                )
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: 'أمر مطور - استخدم بحذر' })
                .setTimestamp();
            
            await message.reply({ embeds: [embed] });
            
            // إرسال إشعار للعضو المستهدف
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor(color)
                    .setTitle(`${emoji} تحديث رصيدك!`)
                    .setDescription(`تم ${action} **${Math.abs(amount).toLocaleString()} كرزة** ${isPositive ? 'إلى' : 'من'} رصيدك`)
                    .addFields(
                        {
                            name: '💰 رصيدك الجديد',
                            value: `${userData.balance.toLocaleString()} كرزة`,
                            inline: true
                        },
                        {
                            name: '🏦 الخادم',
                            value: message.guild.name,
                            inline: true
                        }
                    )
                    .setFooter({ text: 'تم بواسطة مطور البوت' })
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                // تجاهل الخطأ إذا لم يتمكن من إرسال رسالة خاصة
            }
            
        } catch (error) {
            console.error('خطأ في إعطاء الأموال:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في إعطاء الأموال')
                .setDescription('حدث خطأ أثناء محاولة إعطاء الأموال')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
