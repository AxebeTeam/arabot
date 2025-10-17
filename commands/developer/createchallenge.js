const { EmbedBuilder } = require('discord.js');
const Challenge = require('../../models/Challenge');

module.exports = {
    data: {
        name: 'createchallenge',
        description: '[مطور] إنشاء تحدي جديد',
        usage: 'createchallenge',
        category: 'مطور'
    },
    aliases: ['انشاء_تحدي', 'cc'],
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
        
        try {
            // إنشاء التحديات الافتراضية
            const defaultChallenges = [
                // تحديات يومية
                {
                    challengeId: 'daily_messages_50',
                    title: 'ثرثار اليوم',
                    description: 'أرسل 50 رسالة في الخادم',
                    type: 'daily',
                    category: 'messages',
                    target: 50,
                    reward: { money: 200, xp: 100 },
                    difficulty: 'easy'
                },
                {
                    challengeId: 'daily_commands_10',
                    title: 'مستخدم نشط',
                    description: 'استخدم 10 أوامر من البوت',
                    type: 'daily',
                    category: 'commands',
                    target: 10,
                    reward: { money: 150, xp: 75 },
                    difficulty: 'easy'
                },
                {
                    challengeId: 'daily_gambling_win',
                    title: 'محظوظ اليوم',
                    description: 'اربح في المقامرة 3 مرات',
                    type: 'daily',
                    category: 'gambling',
                    target: 3,
                    reward: { money: 500, xp: 200 },
                    difficulty: 'medium'
                },
                
                // تحديات أسبوعية
                {
                    challengeId: 'weekly_messages_500',
                    title: 'ثرثار الأسبوع',
                    description: 'أرسل 500 رسالة خلال الأسبوع',
                    type: 'weekly',
                    category: 'messages',
                    target: 500,
                    reward: { money: 1500, xp: 750 },
                    difficulty: 'medium'
                },
                {
                    challengeId: 'weekly_investment',
                    title: 'مستثمر ذكي',
                    description: 'أنشئ 3 استثمارات جديدة',
                    type: 'weekly',
                    category: 'investment',
                    target: 3,
                    reward: { money: 2000, xp: 500 },
                    difficulty: 'medium'
                },
                {
                    challengeId: 'weekly_level_up',
                    title: 'صاعد بقوة',
                    description: 'ارتفع 5 مستويات',
                    type: 'weekly',
                    category: 'level',
                    target: 5,
                    reward: { money: 3000, xp: 1000 },
                    difficulty: 'hard'
                },
                
                // تحديات شهرية
                {
                    challengeId: 'monthly_messages_2000',
                    title: 'أسطورة الدردشة',
                    description: 'أرسل 2000 رسالة خلال الشهر',
                    type: 'monthly',
                    category: 'messages',
                    target: 2000,
                    reward: { money: 10000, xp: 5000 },
                    difficulty: 'hard'
                },
                {
                    challengeId: 'monthly_wealth',
                    title: 'جامع الثروات',
                    description: 'اجمع 50,000 كرزة',
                    type: 'monthly',
                    category: 'social',
                    target: 50000,
                    reward: { money: 15000, xp: 7500, badge: 'مليونير كرز' },
                    difficulty: 'legendary'
                },
                
                // تحديات خاصة
                {
                    challengeId: 'special_jackpot',
                    title: 'الجاك بوت الأسطوري',
                    description: 'اربح الجاك بوت في السلوت ماشين',
                    type: 'special',
                    category: 'gambling',
                    target: 1,
                    reward: { money: 25000, xp: 10000, badge: 'ملك الحظ' },
                    difficulty: 'legendary'
                },
                {
                    challengeId: 'special_level_50',
                    title: 'الأسطورة',
                    description: 'وصل إلى المستوى 50',
                    type: 'special',
                    category: 'level',
                    target: 50,
                    reward: { money: 20000, xp: 15000, badge: 'أسطورة الخادم' },
                    difficulty: 'legendary'
                }
            ];
            
            let createdCount = 0;
            let updatedCount = 0;
            
            for (const challengeData of defaultChallenges) {
                const existingChallenge = await Challenge.findOne({ challengeId: challengeData.challengeId });
                
                if (existingChallenge) {
                    // تحديث التحدي الموجود
                    await Challenge.updateOne({ challengeId: challengeData.challengeId }, challengeData);
                    updatedCount++;
                } else {
                    // إنشاء تحدي جديد
                    const newChallenge = new Challenge(challengeData);
                    await newChallenge.save();
                    createdCount++;
                }
            }
            
            const embed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('✅ تم إنشاء التحديات بنجاح!')
                .setDescription('تم إعداد نظام التحديات بالكامل')
                .addFields(
                    {
                        name: '🆕 تحديات جديدة',
                        value: `${createdCount} تحدي`,
                        inline: true
                    },
                    {
                        name: '🔄 تحديات محدثة',
                        value: `${updatedCount} تحدي`,
                        inline: true
                    },
                    {
                        name: '📊 إجمالي التحديات',
                        value: `${createdCount + updatedCount} تحدي`,
                        inline: true
                    }
                )
                .addFields({
                    name: '📋 أنواع التحديات المتاحة',
                    value: [
                        '📅 **يومية:** تحديات تتجدد كل يوم',
                        '📆 **أسبوعية:** تحديات تتجدد كل أسبوع', 
                        '📊 **شهرية:** تحديات تتجدد كل شهر',
                        '⭐ **خاصة:** تحديات فريدة ونادرة'
                    ].join('\n'),
                    inline: false
                })
                .setFooter({ text: 'استخدم !challenges لعرض التحديات المتاحة' })
                .setTimestamp();
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('خطأ في إنشاء التحديات:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في إنشاء التحديات')
                .setDescription('حدث خطأ أثناء محاولة إنشاء التحديات')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
