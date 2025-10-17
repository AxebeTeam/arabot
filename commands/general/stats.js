const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'stats',
        description: 'عرض إحصائياتك الشاملة في البوت',
        usage: 'stats [@عضو]',
        category: 'عام'
    },
    aliases: ['احصائيات', 'احصائياتي', 'profile'],
    cooldown: 5,
    async execute(message, args, client) {
        const targetUser = message.mentions.users.first() || client.users.cache.get(args[0]) || message.author;
        
        try {
            let userData = await User.findOne({ userId: targetUser.id });
            if (!userData) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ لا توجد بيانات')
                    .setDescription(`لا توجد بيانات متاحة لـ **${targetUser.tag}**`)
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            // البحث عن بيانات الخادم الحالي
            let serverLevel = userData.serverLevels.find(sl => sl.guildId === message.guild.id);
            if (!serverLevel) {
                serverLevel = { guildId: message.guild.id, xp: 0, level: 1 };
            }
            
            // حساب إحصائيات الاستثمار
            let totalInvestmentValue = 0;
            let totalInvestmentEarnings = 0;
            if (userData.investments) {
                userData.investments.forEach(investment => {
                    totalInvestmentValue += investment.amount;
                    totalInvestmentEarnings += investment.totalEarned;
                });
            }
            
            // حساب إحصائيات المقامرة
            const gamblingStats = userData.gambling || { totalWon: 0, totalLost: 0, streak: 0, bestStreak: 0 };
            const gamblingProfit = gamblingStats.totalWon - gamblingStats.totalLost;
            
            // إجمالي الثروة
            const totalWealth = userData.balance + userData.bank + totalInvestmentValue;
            
            const embed = new EmbedBuilder()
                .setColor('#FFD700')
                .setTitle(`📊 إحصائيات ${targetUser.username}`)
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .addFields(
                    {
                        name: '💰 الوضع المالي',
                        value: [
                            `**الرصيد:** ${userData.balance.toLocaleString()} كرزة`,
                            `**البنك:** ${userData.bank.toLocaleString()} كرزة`,
                            `**الاستثمارات:** ${totalInvestmentValue.toLocaleString()} كرزة`,
                            `**إجمالي الثروة:** ${totalWealth.toLocaleString()} كرزة`
                        ].join('\n'),
                        inline: true
                    },
                    {
                        name: '⭐ مستوى الخادم',
                        value: [
                            `**المستوى:** ${serverLevel.level}`,
                            `**XP:** ${serverLevel.xp.toLocaleString()}`,
                            `**المستوى العام:** ${userData.globalLevel}`,
                            `**XP العام:** ${userData.globalXp.toLocaleString()}`
                        ].join('\n'),
                        inline: true
                    },
                    {
                        name: '📈 الاستثمارات',
                        value: [
                            `**عدد الاستثمارات:** ${userData.investments ? userData.investments.length : 0}/5`,
                            `**قيمة الاستثمارات:** ${totalInvestmentValue.toLocaleString()} كرزة`,
                            `**إجمالي الأرباح:** ${totalInvestmentEarnings.toLocaleString()} كرزة`,
                            `**العائد:** ${totalInvestmentValue > 0 ? ((totalInvestmentEarnings / totalInvestmentValue) * 100).toFixed(1) : 0}%`
                        ].join('\n'),
                        inline: false
                    },
                    {
                        name: '🎲 إحصائيات المقامرة',
                        value: [
                            `**إجمالي المكاسب:** ${gamblingStats.totalWon.toLocaleString()} كرزة`,
                            `**إجمالي الخسائر:** ${gamblingStats.totalLost.toLocaleString()} كرزة`,
                            `**صافي الربح:** ${gamblingProfit >= 0 ? '+' : ''}${gamblingProfit.toLocaleString()} كرزة`,
                            `**أفضل سلسلة:** ${gamblingStats.bestStreak} انتصار`
                        ].join('\n'),
                        inline: true
                    },
                    {
                        name: '📊 إحصائيات عامة',
                        value: [
                            `**الرسائل المرسلة:** ${userData.messagesCount.toLocaleString()}`,
                            `**الأوامر المستخدمة:** ${userData.commandsUsed.toLocaleString()}`,
                            `**تاريخ التسجيل:** <t:${Math.floor(userData.createdAt.getTime() / 1000)}:R>`,
                            `**آخر نشاط:** <t:${Math.floor(userData.updatedAt.getTime() / 1000)}:R>`
                        ].join('\n'),
                        inline: true
                    }
                )
                .setFooter({ 
                    text: `${message.guild.name} • طلب من ${message.author.tag}`, 
                    iconURL: message.guild.iconURL() 
                })
                .setTimestamp();
            
            // إضافة شارات الإنجازات
            const badges = calculateBadges(userData, serverLevel);
            if (badges.length > 0) {
                embed.addFields({
                    name: '🏆 الشارات والإنجازات',
                    value: badges.join('\n'),
                    inline: false
                });
            }
            
            // إضافة تقييم الأداء
            const performance = calculatePerformanceRating(userData, serverLevel, totalWealth);
            embed.addFields({
                name: '⭐ تقييم الأداء',
                value: `${performance.rating} - ${performance.description}`,
                inline: false
            });
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في عرض الإحصائيات:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ خطأ في عرض الإحصائيات')
                .setDescription('حدث خطأ أثناء محاولة عرض الإحصائيات')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};

function calculateBadges(userData, serverLevel) {
    const badges = [];
    
    // شارات المستوى
    if (serverLevel.level >= 10) badges.push('🥉 مبتدئ متقدم');
    if (serverLevel.level >= 25) badges.push('🥈 خبير الخادم');
    if (serverLevel.level >= 50) badges.push('🥇 أسطورة الخادم');
    if (serverLevel.level >= 100) badges.push('👑 إمبراطور الخادم');
    
    // شارات الثروة
    const totalWealth = userData.balance + userData.bank;
    if (totalWealth >= 10000) badges.push('💰 جامع الثروات');
    if (totalWealth >= 50000) badges.push('💎 مليونير كرز');
    if (totalWealth >= 100000) badges.push('🏆 إمبراطور الاقتصاد');
    
    // شارات الاستثمار
    if (userData.investments && userData.investments.length >= 3) badges.push('📈 مستثمر ذكي');
    if (userData.investments && userData.investments.length === 5) badges.push('🏦 خبير الاستثمار');
    
    // شارات المقامرة
    if (userData.gambling) {
        if (userData.gambling.bestStreak >= 5) badges.push('🔥 محظوظ');
        if (userData.gambling.bestStreak >= 10) badges.push('🌟 أسطورة الحظ');
        if (userData.gambling.totalWon >= 50000) badges.push('🎰 ملك المقامرة');
    }
    
    // شارات النشاط
    if (userData.messagesCount >= 1000) badges.push('💬 ثرثار');
    if (userData.messagesCount >= 5000) badges.push('📢 خطيب الخادم');
    if (userData.commandsUsed >= 100) badges.push('🤖 خبير البوت');
    
    return badges;
}

function calculatePerformanceRating(userData, serverLevel, totalWealth) {
    let score = 0;
    
    // نقاط المستوى
    score += serverLevel.level * 2;
    
    // نقاط الثروة
    score += Math.floor(totalWealth / 1000);
    
    // نقاط النشاط
    score += Math.floor(userData.messagesCount / 100);
    score += userData.commandsUsed;
    
    // نقاط الاستثمار
    if (userData.investments) {
        score += userData.investments.length * 10;
    }
    
    // تحديد التقييم
    if (score >= 500) return { rating: '🌟🌟🌟🌟🌟', description: 'أسطوري - أنت نجم الخادم!' };
    if (score >= 300) return { rating: '🌟🌟🌟🌟', description: 'ممتاز - أداء رائع جداً!' };
    if (score >= 200) return { rating: '🌟🌟🌟', description: 'جيد جداً - استمر هكذا!' };
    if (score >= 100) return { rating: '🌟🌟', description: 'جيد - تحسن ملحوظ!' };
    if (score >= 50) return { rating: '🌟', description: 'مبتدئ - بداية جيدة!' };
    
    return { rating: '⭐', description: 'جديد - مرحباً بك!' };
}
