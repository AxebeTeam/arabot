const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const User = require('../../models/User');

module.exports = {
    data: {
        name: 'investments',
        description: 'عرض استثماراتك وجمع الأرباح',
        usage: 'investments',
        category: 'اقتصاد'
    },
    aliases: ['استثماراتي', 'محفظتي', 'portfolio'],
    cooldown: 3,
    async execute(message, args, client) {
        try {
            let userData = await User.findOne({ userId: message.author.id });
            if (!userData || !userData.investments || userData.investments.length === 0) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('📊 محفظة الاستثمارات')
                    .setDescription('ليس لديك أي استثمارات حالياً')
                    .addFields({
                        name: '💡 نصيحة',
                        value: 'استخدم `!invest` لبدء الاستثمار والحصول على أرباح يومية!'
                    })
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            const now = new Date();
            let totalValue = 0;
            let totalEarnings = 0;
            let availableClaims = 0;
            
            const investmentFields = [];
            
            for (let i = 0; i < userData.investments.length; i++) {
                const investment = userData.investments[i];
                const investmentInfo = getInvestmentInfo(investment.type);
                
                // حساب الأرباح المتاحة
                const daysSinceLastClaim = Math.floor((now - investment.lastClaim) / (1000 * 60 * 60 * 24));
                const availableEarnings = Math.floor(investment.amount * investmentInfo.dailyReturn / 100 * daysSinceLastClaim);
                
                if (availableEarnings > 0) availableClaims++;
                
                totalValue += investment.amount;
                totalEarnings += investment.totalEarned;
                
                // حساب عمر الاستثمار
                const daysSinceStart = Math.floor((now - investment.startDate) / (1000 * 60 * 60 * 24));
                
                investmentFields.push({
                    name: `💼 ${investmentInfo.name} #${i + 1}`,
                    value: [
                        `**المبلغ:** ${investment.amount.toLocaleString()} كرزة`,
                        `**العمر:** ${daysSinceStart} يوم`,
                        `**الأرباح المتاحة:** ${availableEarnings.toLocaleString()} كرزة`,
                        `**إجمالي الأرباح:** ${investment.totalEarned.toLocaleString()} كرزة`
                    ].join('\n'),
                    inline: true
                });
            }
            
            const embed = new EmbedBuilder()
                .setColor('#FFD700')
                .setTitle('📊 محفظة الاستثمارات')
                .setDescription(`إجمالي استثماراتك: **${userData.investments.length}/5**`)
                .addFields(
                    {
                        name: '💰 إجمالي قيمة الاستثمارات',
                        value: `${totalValue.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '📈 إجمالي الأرباح المحققة',
                        value: `${totalEarnings.toLocaleString()} كرزة`,
                        inline: true
                    },
                    {
                        name: '🎁 أرباح متاحة للجمع',
                        value: `${availableClaims} استثمار`,
                        inline: true
                    }
                )
                .addFields(investmentFields)
                .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: 'الأرباح تُحسب كل 24 ساعة' })
                .setTimestamp();
            
            // إضافة أزرار التفاعل
            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('claim_all')
                        .setLabel('جمع جميع الأرباح')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('💰')
                        .setDisabled(availableClaims === 0),
                    new ButtonBuilder()
                        .setCustomId('withdraw_investment')
                        .setLabel('سحب استثمار')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('🏦')
                );
            
            const reply = await message.reply({ embeds: [embed], components: [row] });
            
            // معالج التفاعل مع الأزرار
            const collector = reply.createMessageComponentCollector({ 
                time: 60000 
            });
            
            collector.on('collect', async interaction => {
                if (interaction.user.id !== message.author.id) {
                    return interaction.reply({ 
                        content: 'هذه المحفظة ليست لك!', 
                        ephemeral: true 
                    });
                }
                
                if (interaction.customId === 'claim_all') {
                    await handleClaimAll(interaction, userData);
                } else if (interaction.customId === 'withdraw_investment') {
                    await handleWithdraw(interaction, userData);
                }
            });
            
            collector.on('end', () => {
                const disabledRow = new ActionRowBuilder()
                    .addComponents(
                        row.components.map(button => button.setDisabled(true))
                    );
                reply.edit({ components: [disabledRow] }).catch(() => {});
            });
            
        } catch (error) {
            console.error('خطأ في عرض الاستثمارات:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ خطأ في عرض الاستثمارات')
                .setDescription('حدث خطأ أثناء محاولة عرض الاستثمارات')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};

async function handleClaimAll(interaction, userData) {
    const now = new Date();
    let totalClaimed = 0;
    
    for (let investment of userData.investments) {
        const investmentInfo = getInvestmentInfo(investment.type);
        const daysSinceLastClaim = Math.floor((now - investment.lastClaim) / (1000 * 60 * 60 * 24));
        
        if (daysSinceLastClaim > 0) {
            // محاكاة المخاطر للاستثمارات عالية المخاطر
            let earnings = Math.floor(investment.amount * investmentInfo.dailyReturn / 100 * daysSinceLastClaim);
            
            if (investment.type === 'risky') {
                // 20% احتمال خسارة للاستثمارات عالية المخاطر
                const risk = Math.random();
                if (risk < 0.2) {
                    earnings = -Math.floor(earnings * 0.5); // خسارة 50% من الأرباح المتوقعة
                }
            }
            
            totalClaimed += earnings;
            investment.totalEarned += Math.max(0, earnings);
            investment.lastClaim = now;
        }
    }
    
    userData.balance += Math.max(0, totalClaimed);
    await userData.save();
    
    const embed = new EmbedBuilder()
        .setColor(totalClaimed >= 0 ? '#00FF00' : '#FF0000')
        .setTitle(totalClaimed >= 0 ? '✅ تم جمع الأرباح!' : '📉 نتائج متقلبة!')
        .setDescription(
            totalClaimed >= 0 
                ? `تم جمع **${totalClaimed.toLocaleString()} كرزة** من استثماراتك!`
                : `تأثرت استثماراتك بتقلبات السوق. الخسارة: **${Math.abs(totalClaimed).toLocaleString()} كرزة**`
        )
        .addFields({
            name: '💰 رصيدك الجديد',
            value: `${userData.balance.toLocaleString()} كرزة`,
            inline: true
        })
        .setTimestamp();
    
    await interaction.update({ embeds: [embed], components: [] });
}

async function handleWithdraw(interaction, userData) {
    // هذه ميزة متقدمة يمكن تطويرها لاحقاً
    const embed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle('🚧 ميزة قيد التطوير')
        .setDescription('ميزة سحب الاستثمارات ستكون متاحة قريباً!')
        .setTimestamp();
    
    await interaction.update({ embeds: [embed], components: [] });
}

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
