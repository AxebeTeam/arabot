const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'transfer',
        description: 'تحويل أموال لعضو آخر',
        usage: 'transfer <@عضو> <مبلغ>',
        category: 'اقتصاد'
    },
    aliases: ['تحويل', 'send', 'pay'],
    cooldown: 5,
    async execute(message, args, client) {
        // التحقق من وجود العضو المحدد
        const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]);
        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ عضو غير محدد')
                .setDescription('يرجى تحديد العضو المراد تحويل الأموال إليه')
                .addFields({
                    name: '📝 الاستخدام',
                    value: '`!transfer @عضو مبلغ`\n`!transfer @عضو 500`'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من عدم تحويل الأموال للنفس
        if (targetUser.id === message.author.id) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن التحويل لنفسك')
                .setDescription('لا يمكنك تحويل الأموال لنفسك!')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من عدم تحويل الأموال للبوت
        if (targetUser.bot) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ لا يمكن التحويل للبوتات')
                .setDescription('لا يمكنك تحويل الأموال للبوتات!')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من وجود المبلغ
        const amount = parseInt(args[1]);
        if (!amount || amount <= 0 || isNaN(amount)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ غير صحيح')
                .setDescription('يرجى تحديد مبلغ صحيح للتحويل')
                .addFields({
                    name: '📝 الاستخدام',
                    value: '`!transfer @عضو مبلغ`\n`!transfer @عضو 500`'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من الحد الأدنى والأقصى للتحويل
        if (amount < 10) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ قليل جداً')
                .setDescription('الحد الأدنى للتحويل هو 10 كرزة')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        if (amount > 100000) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ كبير جداً')
                .setDescription('الحد الأقصى للتحويل هو 100,000 كرزة')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        try {
            // البحث عن بيانات المرسل
            let senderData = await User.findOne({ userId: message.author.id });
            if (!senderData) {
                senderData = new User({
                    userId: message.author.id,
                    username: message.author.username,
                    balance: 0,
                    bank: 0
                });
                await senderData.save();
            }
            
            // التحقق من وجود رصيد كافي
            if (senderData.balance < amount) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ رصيد غير كافي')
                    .setDescription(`ليس لديك رصيد كافي للتحويل`)
                    .addFields(
                        {
                            name: '💰 رصيدك الحالي',
                            value: `${senderData.balance.toLocaleString()} كرزة`,
                            inline: true
                        },
                        {
                            name: '💸 المبلغ المطلوب',
                            value: `${amount.toLocaleString()} كرزة`,
                            inline: true
                        },
                        {
                            name: '📉 النقص',
                            value: `${(amount - senderData.balance).toLocaleString()} كرزة`,
                            inline: true
                        }
                    )
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            // البحث عن بيانات المستقبل أو إنشاؤها
            let receiverData = await User.findOne({ userId: targetUser.id });
            if (!receiverData) {
                receiverData = new User({
                    userId: targetUser.id,
                    username: targetUser.username,
                    balance: 0,
                    bank: 0
                });
            }
            
            // حساب رسوم التحويل (2% من المبلغ، بحد أدنى 1 وحد أقصى 100)
            const feeRate = 0.02;
            const fee = Math.max(1, Math.min(100, Math.floor(amount * feeRate)));
            const finalAmount = amount - fee;
            
            // تنفيذ التحويل
            senderData.balance -= amount;
            receiverData.balance += finalAmount;
            
            await senderData.save();
            await receiverData.save();
            
            // إرسال إشعار للمستقبل
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('💰 تم استلام تحويل!')
                    .setDescription(`تم تحويل أموال إليك من **${message.author.tag}**`)
                    .addFields(
                        { name: '💵 المبلغ المستلم', value: `${finalAmount.toLocaleString()} كرزة`, inline: true },
                        { name: '🏦 الخادم', value: message.guild.name, inline: true },
                        { name: '📅 التاريخ', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
                    )
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                // تجاهل الخطأ إذا لم يتمكن من إرسال رسالة خاصة
            }
            
            // رسالة التأكيد
            const successEmbed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('✅ تم التحويل بنجاح!')
                .setDescription(`تم تحويل الأموال بنجاح إلى **${targetUser.tag}**`)
                .addFields(
                    {
                        name: '💸 المبلغ المحول',
                        value: `${amount.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '💰 المبلغ المستلم',
                        value: `${finalAmount.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '💳 رسوم التحويل',
                        value: `${fee.toLocaleString()} كرزة (${(feeRate * 100)}%)`,
                        inline: true
                    },
                    {
                        name: '📊 رصيدك الجديد',
                        value: `${senderData.balance.toLocaleString()} كرزة`,
                        inline: false
                    }
                )
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: `تحويل من ${message.author.tag}` })
                .setTimestamp();
            
            await message.reply({ embeds: [successEmbed] });
            
        } catch (error) {
            console.error('خطأ في تحويل الأموال:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في التحويل')
                .setDescription('حدث خطأ أثناء محاولة تحويل الأموال')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
