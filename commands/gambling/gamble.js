const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'gamble',
        description: 'جرب حظك واربح أو اخسر أموالك!',
        usage: 'gamble <مبلغ>',
        category: 'مقامرة'
    },
    aliases: ['جرب_حظك', 'مقامرة', 'حظ'],
    cooldown: 10,
    async execute(message, args, client) {
        const amount = parseInt(args[0]);
        
        // التحقق من صحة المبلغ
        if (!amount || amount <= 0 || isNaN(amount)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ غير صحيح')
                .setDescription('يرجى إدخال مبلغ صحيح للمقامرة')
                .addFields({
                    name: '📝 الاستخدام',
                    value: '`!gamble <مبلغ>`\n`!gamble 500`'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // الحد الأدنى والأقصى للمقامرة
        if (amount < 50) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ قليل جداً')
                .setDescription('الحد الأدنى للمقامرة هو 50 كرزة')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        if (amount > 10000) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ كبير جداً')
                .setDescription('الحد الأقصى للمقامرة هو 10,000 كرزة')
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
                    .setDescription(`ليس لديك رصيد كافي للمقامرة`)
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
            
            // التحقق من التبريد (10 ثوانِ)
            const now = new Date();
            if (userData.gambling && userData.gambling.lastGamble) {
                const timeDiff = now - userData.gambling.lastGamble;
                if (timeDiff < 10000) {
                    const timeLeft = Math.ceil((10000 - timeDiff) / 1000);
                    const embed = new EmbedBuilder()
                        .setColor('#FF0000')
                        .setTitle('⏰ تبريد المقامرة')
                        .setDescription(`يرجى الانتظار ${timeLeft} ثانية قبل المقامرة مرة أخرى`)
                        .setTimestamp();
                    
                    return message.reply({ embeds: [embed] });
                }
            }
            
            // تهيئة بيانات المقامرة إذا لم تكن موجودة
            if (!userData.gambling) {
                userData.gambling = {
                    totalWon: 0,
                    totalLost: 0,
                    streak: 0,
                    bestStreak: 0
                };
            }
            
            // خصم المبلغ
            userData.balance -= amount;
            userData.gambling.lastGamble = now;
            
            // نظام المقامرة المتقدم
            const result = calculateGambleResult(amount, userData.gambling.streak);
            
            let finalAmount = 0;
            let resultText = '';
            let color = '';
            let emoji = '';
            
            if (result.won) {
                finalAmount = result.winAmount;
                userData.balance += finalAmount;
                userData.gambling.totalWon += finalAmount - amount;
                userData.gambling.streak += 1;
                
                if (userData.gambling.streak > userData.gambling.bestStreak) {
                    userData.gambling.bestStreak = userData.gambling.streak;
                }
                
                resultText = result.message;
                color = '#00FF00';
                emoji = result.emoji;
            } else {
                userData.gambling.totalLost += amount;
                userData.gambling.streak = 0;
                
                resultText = result.message;
                color = '#FF0000';
                emoji = result.emoji;
            }
            
            await userData.save();
            
            // إنشاء الرسالة
            const embed = new EmbedBuilder()
                .setColor(color)
                .setTitle(`${emoji} نتيجة المقامرة`)
                .setDescription(resultText)
                .addFields(
                    {
                        name: '💰 المبلغ المراهن',
                        value: `${amount.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: result.won ? '🎉 المكسب' : '💸 الخسارة',
                        value: result.won ? 
                            `${(finalAmount - amount).toLocaleString()} كرزة` : 
                            `${amount.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '💳 رصيدك الجديد',
                        value: `${userData.balance.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '🔥 السلسلة الحالية',
                        value: `${userData.gambling.streak} انتصار متتالي`,
                        inline: true
                    },
                    {
                        name: '🏆 أفضل سلسلة',
                        value: `${userData.gambling.bestStreak} انتصار`,
                        inline: true
                    },
                    {
                        name: '📊 الإحصائيات',
                        value: `ربح: ${userData.gambling.totalWon.toLocaleString()}\nخسارة: ${userData.gambling.totalLost.toLocaleString()}`,
                        inline: true
                    }
                )
                .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: 'المقامرة قد تؤدي إلى خسائر! العب بحذر' })
                .setTimestamp();
            
            // إضافة رسائل خاصة للإنجازات
            if (result.special) {
                embed.addFields({
                    name: '🌟 إنجاز خاص!',
                    value: result.special,
                    inline: false
                });
            }
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في المقامرة:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في المقامرة')
                .setDescription('حدث خطأ أثناء محاولة المقامرة')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};

function calculateGambleResult(amount, streak) {
    const random = Math.random();
    
    // زيادة احتمالات الفوز مع السلسلة (حتى حد معين)
    let winChance = 0.45; // 45% احتمال فوز أساسي
    if (streak >= 3) winChance = 0.35; // تقليل الاحتمال مع السلاسل الطويلة
    if (streak >= 5) winChance = 0.25;
    
    if (random < winChance) {
        // فوز!
        const winMultipliers = [
            { chance: 0.60, multiplier: 1.5, message: 'فوز جيد! 🎉', emoji: '🎉' },
            { chance: 0.25, multiplier: 2.0, message: 'فوز رائع! 🌟', emoji: '🌟' },
            { chance: 0.10, multiplier: 3.0, message: 'فوز مذهل! 💎', emoji: '💎' },
            { chance: 0.04, multiplier: 5.0, message: 'فوز أسطوري! 👑', emoji: '👑' },
            { chance: 0.01, multiplier: 10.0, message: 'جاك بوت! أنت محظوظ جداً! 🔥', emoji: '🔥', special: 'حصلت على الجاك بوت! هذا نادر جداً!' }
        ];
        
        let cumulativeChance = 0;
        for (const win of winMultipliers) {
            cumulativeChance += win.chance;
            if (random < winChance * cumulativeChance) {
                return {
                    won: true,
                    winAmount: Math.floor(amount * win.multiplier),
                    message: win.message,
                    emoji: win.emoji,
                    special: win.special
                };
            }
        }
    }
    
    // خسارة
    const lossMessages = [
        { message: 'حظ سيء هذه المرة! 😔', emoji: '😔' },
        { message: 'لم تحالفك الحظوظ! 💔', emoji: '💔' },
        { message: 'خسارة مؤلمة! 😢', emoji: '😢' },
        { message: 'السوق لم يكن في صالحك! 📉', emoji: '📉' }
    ];
    
    const randomLoss = lossMessages[Math.floor(Math.random() * lossMessages.length)];
    
    return {
        won: false,
        message: randomLoss.message,
        emoji: randomLoss.emoji
    };
}
