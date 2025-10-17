const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'slots',
        description: 'العب سلوت ماشين واربح جوائز كبيرة!',
        usage: 'slots <مبلغ>',
        category: 'مقامرة'
    },
    aliases: ['سلوت', 'ماكينة', 'slot'],
    cooldown: 5,
    async execute(message, args, client) {
        const amount = parseInt(args[0]);
        
        // التحقق من صحة المبلغ
        if (!amount || amount <= 0 || isNaN(amount)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ غير صحيح')
                .setDescription('يرجى إدخال مبلغ صحيح للعب السلوت')
                .addFields({
                    name: '📝 الاستخدام',
                    value: '`!slots <مبلغ>`\n`!slots 100`'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // الحد الأدنى والأقصى
        if (amount < 25) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ قليل جداً')
                .setDescription('الحد الأدنى للعب السلوت هو 25 كرزة')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        if (amount > 5000) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ مبلغ كبير جداً')
                .setDescription('الحد الأقصى للعب السلوت هو 5,000 كرزة')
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
                    .setDescription(`ليس لديك رصيد كافي للعب السلوت`)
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
            
            // تهيئة بيانات المقامرة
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
            
            // تشغيل السلوت ماشين
            const result = spinSlotMachine();
            
            // حساب الجائزة
            const winAmount = Math.floor(amount * result.multiplier);
            
            let color = '#FF0000';
            let resultText = 'خسارة! حاول مرة أخرى 😔';
            
            if (result.multiplier > 0) {
                userData.balance += winAmount;
                userData.gambling.totalWon += winAmount - amount;
                color = '#00FF00';
                resultText = result.message;
                
                if (result.multiplier >= 5) {
                    userData.gambling.streak += 1;
                    if (userData.gambling.streak > userData.gambling.bestStreak) {
                        userData.gambling.bestStreak = userData.gambling.streak;
                    }
                }
            } else {
                userData.gambling.totalLost += amount;
                userData.gambling.streak = 0;
            }
            
            await userData.save();
            
            // إنشاء الرسالة
            const embed = new EmbedBuilder()
                .setColor(color)
                .setTitle('🎰 سلوت ماشين')
                .setDescription(`**${result.display}**\n\n${resultText}`)
                .addFields(
                    {
                        name: '💰 المبلغ المراهن',
                        value: `${amount.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: result.multiplier > 0 ? '🎉 الجائزة' : '💸 الخسارة',
                        value: result.multiplier > 0 ? 
                            `${winAmount.toLocaleString()} كرزة (×${result.multiplier})` : 
                            `${amount.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '💳 رصيدك الجديد',
                        value: `${userData.balance.toLocaleString()} كرزة`,
                        inline: true
                    }
                )
                .setFooter({ text: 'جرب حظك مرة أخرى!' })
                .setTimestamp();
            
            // إضافة معلومات الجوائز
            embed.addFields({
                name: '🏆 جدول الجوائز',
                value: [
                    '🍒🍒🍒 = ×2',
                    '🍋🍋🍋 = ×3', 
                    '🍊🍊🍊 = ×4',
                    '🍇🍇🍇 = ×5',
                    '💎💎💎 = ×10',
                    '👑👑👑 = ×20',
                    '🔥🔥🔥 = ×50 (جاك بوت!)'
                ].join('\n'),
                inline: false
            });
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في السلوت ماشين:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في السلوت ماشين')
                .setDescription('حدث خطأ أثناء تشغيل السلوت ماشين')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};

function spinSlotMachine() {
    const symbols = [
        { emoji: '🍒', weight: 30 },
        { emoji: '🍋', weight: 25 },
        { emoji: '🍊', weight: 20 },
        { emoji: '🍇', weight: 15 },
        { emoji: '💎', weight: 7 },
        { emoji: '👑', weight: 2.5 },
        { emoji: '🔥', weight: 0.5 }
    ];
    
    // إنشاء مصفوفة مرجحة
    const weightedSymbols = [];
    symbols.forEach(symbol => {
        for (let i = 0; i < symbol.weight * 10; i++) {
            weightedSymbols.push(symbol.emoji);
        }
    });
    
    // تدوير البكرات الثلاث
    const reel1 = weightedSymbols[Math.floor(Math.random() * weightedSymbols.length)];
    const reel2 = weightedSymbols[Math.floor(Math.random() * weightedSymbols.length)];
    const reel3 = weightedSymbols[Math.floor(Math.random() * weightedSymbols.length)];
    
    const display = `${reel1} | ${reel2} | ${reel3}`;
    
    // التحقق من الفوز
    if (reel1 === reel2 && reel2 === reel3) {
        // ثلاث رموز متطابقة!
        const winConditions = {
            '🍒': { multiplier: 2, message: 'ثلاث كرز! فوز جميل! 🍒' },
            '🍋': { multiplier: 3, message: 'ثلاث ليمونات! فوز رائع! 🍋' },
            '🍊': { multiplier: 4, message: 'ثلاث برتقالات! فوز ممتاز! 🍊' },
            '🍇': { multiplier: 5, message: 'ثلاث عنب! فوز مذهل! 🍇' },
            '💎': { multiplier: 10, message: 'ثلاث ألماسات! فوز أسطوري! 💎' },
            '👑': { multiplier: 20, message: 'ثلاث تيجان! فوز ملكي! 👑' },
            '🔥': { multiplier: 50, message: 'جاك بوت! أنت محظوظ جداً! 🔥🔥🔥' }
        };
        
        return {
            display,
            ...winConditions[reel1]
        };
    }
    
    // التحقق من فوز جزئي (رمزان متطابقان)
    if (reel1 === reel2 || reel2 === reel3 || reel1 === reel3) {
        const partialWins = {
            '💎': { multiplier: 1.5, message: 'ألماستان! فوز جزئي جيد! 💎' },
            '👑': { multiplier: 2, message: 'تاجان! فوز جزئي رائع! 👑' },
            '🔥': { multiplier: 3, message: 'نارتان! فوز جزئي مذهل! 🔥' }
        };
        
        const matchingSymbol = reel1 === reel2 ? reel1 : (reel2 === reel3 ? reel2 : reel1);
        
        if (partialWins[matchingSymbol]) {
            return {
                display,
                ...partialWins[matchingSymbol]
            };
        }
    }
    
    // لا يوجد فوز
    return {
        display,
        multiplier: 0,
        message: 'لم تحالفك الحظوظ هذه المرة!'
    };
}
