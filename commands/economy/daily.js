const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'daily',
        description: 'احصل على مكافأتك اليومية',
        usage: 'daily',
        category: 'اقتصاد'
    },
    aliases: ['يومي', 'مكافأة'],
    cooldown: 5,
    async execute(message, args, client) {
        try {
            // البحث عن المستخدم في قاعدة البيانات أو إنشاؤه
            let userData = await User.findOne({ userId: message.author.id });
            
            if (!userData) {
                userData = new User({
                    userId: message.author.id,
                    username: message.author.username,
                    balance: 0,
                    bank: 0
                });
            }
            
            const now = new Date();
            const lastDaily = userData.lastDaily;
            
            // التحقق من إمكانية الحصول على المكافأة اليومية
            if (lastDaily) {
                const nextDaily = new Date(lastDaily.getTime() + 24 * 60 * 60 * 1000);
                
                if (now < nextDaily) {
                    const timeLeft = nextDaily.getTime() - now.getTime();
                    const hoursLeft = Math.floor(timeLeft / (1000 * 60 * 60));
                    const minutesLeft = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
                    
                    const embed = new EmbedBuilder()
                        .setColor('#FF0000')
                        .setTitle('⏰ مكافأة غير متاحة')
                        .setDescription('لقد حصلت على مكافأتك اليومية بالفعل!')
                        .addFields({
                            name: '🕐 الوقت المتبقي',
                            value: `${hoursLeft} ساعة و ${minutesLeft} دقيقة`,
                            inline: false
                        })
                        .setFooter({ text: 'عد غداً للحصول على مكافأة جديدة!' })
                        .setTimestamp();
                    
                    return message.reply({ embeds: [embed] });
                }
            }
            
            // حساب المكافأة اليومية
            const baseReward = 100;
            const bonusReward = Math.floor(Math.random() * 50); // مكافأة عشوائية 0-49
            const totalReward = baseReward + bonusReward;
            
            // حساب سلسلة الأيام المتتالية
            let streak = 1;
            if (lastDaily) {
                const daysDiff = Math.floor((now - lastDaily) / (1000 * 60 * 60 * 24));
                if (daysDiff === 1) {
                    // يوم متتالي
                    streak = (userData.dailyStreak || 0) + 1;
                } else if (daysDiff > 1) {
                    // انقطعت السلسلة
                    streak = 1;
                } else {
                    // نفس اليوم (لا يجب أن يحدث بسبب التحقق أعلاه)
                    streak = userData.dailyStreak || 1;
                }
            }
            
            // مكافأة إضافية للسلسلة
            let streakBonus = 0;
            if (streak >= 7) streakBonus = 50;
            else if (streak >= 3) streakBonus = 25;
            
            const finalReward = totalReward + streakBonus;
            
            // تحديث بيانات المستخدم
            userData.balance += finalReward;
            userData.lastDaily = now;
            userData.dailyStreak = streak;
            await userData.save();
            
            // إنشاء الرسالة
            const embed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('🎁 مكافأة يومية!')
                .setDescription(`تهانينا! حصلت على مكافأتك اليومية`)
                .addFields(
                    {
                        name: '💰 المكافأة الأساسية',
                        value: `${baseReward} كرزة`,
                        inline: true
                    },
                    {
                        name: '🎲 مكافأة عشوائية',
                        value: `${bonusReward} كرزة`,
                        inline: true
                    },
                    {
                        name: '🔥 مكافأة السلسلة',
                        value: `${streakBonus} كرزة`,
                        inline: true
                    },
                    {
                        name: '💎 إجمالي المكافأة',
                        value: `**${finalReward} كرزة**`,
                        inline: false
                    },
                    {
                        name: '📊 إحصائيات',
                        value: `السلسلة الحالية: **${streak}** يوم\nرصيدك الحالي: **${userData.balance.toLocaleString()}** كرزة`,
                        inline: false
                    }
                )
                .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: 'عد غداً للحصول على مكافأة أخرى!' })
                .setTimestamp();
            
            // إضافة رسالة خاصة للسلاسل المميزة
            if (streak === 7) {
                embed.addFields({
                    name: '🏆 إنجاز جديد!',
                    value: 'حصلت على مكافأة أسبوع كامل! (+50 كرزة إضافية)',
                    inline: false
                });
            } else if (streak === 30) {
                embed.addFields({
                    name: '👑 إنجاز أسطوري!',
                    value: 'شهر كامل من المكافآت اليومية! أنت مذهل!',
                    inline: false
                });
            }
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في المكافأة اليومية:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ خطأ في المكافأة اليومية')
                .setDescription('حدث خطأ أثناء محاولة الحصول على المكافأة اليومية')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
