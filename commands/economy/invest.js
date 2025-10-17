const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'invest',
        description: 'استثمار أموالك للحصول على أرباح يومية',
        usage: 'invest <نوع> <مبلغ>',
        category: 'اقتصاد'
    },
    aliases: ['استثمار', 'استثمر'],
    cooldown: 5,
    async execute(message, args, client) {
        if (args.length < 2) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ معطيات مطلوبة')
                .setDescription('يرجى تحديد نوع الاستثمار والمبلغ')
                .addFields(
                    {
                        name: '📝 الاستخدام',
                        value: '`!invest <نوع> <مبلغ>`',
                        inline: false
                    },
                    {
                        name: '💼 أنواع الاستثمار',
                        value: [
                            '**آمن** (`safe`) - ربح 2% يومياً، مخاطر قليلة',
                            '**متوسط** (`medium`) - ربح 5% يومياً، مخاطر متوسطة', 
                            '**مخاطر** (`risky`) - ربح 10% يومياً، مخاطر عالية'
                        ].join('\n'),
                        inline: false
                    },
                    {
                        name: '💡 مثال',
                        value: '`!invest safe 1000` - استثمار آمن بمبلغ 1000 كرزة',
                        inline: false
                    }
                )
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const investmentType = args[0].toLowerCase();
        const amount = parseInt(args[1]);
        
        // التحقق من نوع الاستثمار
        const validTypes = ['safe', 'medium', 'risky', 'آمن', 'متوسط', 'مخاطر'];
        if (!validTypes.includes(investmentType)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ نوع استثمار غير صحيح')
                .setDescription('الأنواع المتاحة: `safe`, `medium`, `risky`')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من صحة المبلغ
        if (!amount || amount <= 0 || isNaN(amount)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ غير صحيح')
                .setDescription('يرجى إدخال مبلغ صحيح للاستثمار')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // الحد الأدنى والأقصى للاستثمار
        if (amount < 100) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ قليل جداً')
                .setDescription('الحد الأدنى للاستثمار هو 100 كرزة')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        if (amount > 50000) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ كبير جداً')
                .setDescription('الحد الأقصى للاستثمار هو 50,000 كرزة')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        try {
            // البحث عن المستخدم
            let userData = await User.findOne({ userId: message.author.id });
            if (!userData) {
                userData = new User({
                    userId: message.author.id,
                    username: message.author.username
                });
            }
            
            // التحقق من الرصيد
            if (userData.balance < amount) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ رصيد غير كافي')
                    .setDescription(`ليس لديك رصيد كافي للاستثمار`)
                    .addFields(
                        {
                            name: '💰 رصيدك الحالي',
                            value: `${userData.balance.toLocaleString()} كرزة`,
                            inline: true
                        },
                        {
                            name: '💸 المبلغ المطلوب',
                            value: `${amount.toLocaleString()} كرزة`,
                            inline: true
                        }
                    )
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            // تحويل نوع الاستثمار للإنجليزية
            let finalType = investmentType;
            if (investmentType === 'آمن') finalType = 'safe';
            else if (investmentType === 'متوسط') finalType = 'medium';
            else if (investmentType === 'مخاطر') finalType = 'risky';
            
            // التحقق من عدد الاستثمارات الحالية
            if (userData.investments.length >= 5) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ حد الاستثمارات')
                    .setDescription('لا يمكنك أن تملك أكثر من 5 استثمارات في نفس الوقت')
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            // خصم المبلغ وإنشاء الاستثمار
            userData.balance -= amount;
            userData.investments.push({
                amount: amount,
                type: finalType,
                startDate: new Date(),
                lastClaim: new Date(),
                totalEarned: 0
            });
            
            await userData.save();
            
            // معلومات الاستثمار
            const investmentInfo = getInvestmentInfo(finalType);
            
            const embed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('✅ تم إنشاء الاستثمار بنجاح!')
                .setDescription(`تم استثمار **${amount.toLocaleString()} كرزة** في محفظة **${investmentInfo.name}**`)
                .addFields(
                    {
                        name: '💼 نوع الاستثمار',
                        value: investmentInfo.name,
                        inline: true
                    },
                    {
                        name: '📈 العائد اليومي',
                        value: `${investmentInfo.dailyReturn}%`,
                        inline: true
                    },
                    {
                        name: '⚠️ مستوى المخاطر',
                        value: investmentInfo.risk,
                        inline: true
                    },
                    {
                        name: '💰 الربح المتوقع يومياً',
                        value: `${Math.floor(amount * investmentInfo.dailyReturn / 100).toLocaleString()} كرزة`,
                        inline: false
                    },
                    {
                        name: '📊 رصيدك الجديد',
                        value: `${userData.balance.toLocaleString()} كرزة`,
                        inline: false
                    }
                )
                .setFooter({ text: 'استخدم !investments لعرض جميع استثماراتك' })
                .setTimestamp();
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في الاستثمار:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في الاستثمار')
                .setDescription('حدث خطأ أثناء محاولة إنشاء الاستثمار')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};

function getInvestmentInfo(type) {
    const investments = {
        safe: {
            name: 'محفظة آمنة 🛡️',
            dailyReturn: 2,
            risk: 'منخفض 🟢'
        },
        medium: {
            name: 'محفظة متوازنة ⚖️',
            dailyReturn: 5,
            risk: 'متوسط 🟡'
        },
        risky: {
            name: 'محفظة عالية المخاطر 🔥',
            dailyReturn: 10,
            risk: 'عالي 🔴'
        }
    };
    
    return investments[type];
}
