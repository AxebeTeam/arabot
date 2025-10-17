const { EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: '8ball',
        description: 'اسأل الكرة السحرية سؤالاً',
        usage: '8ball <سؤالك>',
        category: 'ترفيه'
    },
    aliases: ['كرة', 'سؤال', 'magic8ball'],
    cooldown: 3,
    async execute(message, args, client) {
        const question = args.join(' ');
        
        if (!question) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ سؤال مطلوب')
                .setDescription('يرجى طرح سؤال للكرة السحرية')
                .addFields({
                    name: '📝 الاستخدام',
                    value: '`!8ball هل سأنجح في الامتحان؟`'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const responses = [
            // إجابات إيجابية
            'نعم، بالتأكيد! ✅',
            'نعم، أعتقد ذلك 👍',
            'الاحتمال كبير جداً 🎯',
            'نعم، دون شك 💯',
            'يمكنك الاعتماد على ذلك 🤝',
            'كما أراه، نعم 👀',
            'الأرجح أن نعم 📈',
            'التوقعات جيدة 🌟',
            'نعم 😊',
            'الإشارات تقول نعم 📡',
            
            // إجابات محايدة
            'اسأل مرة أخرى لاحقاً 🔄',
            'لا أستطيع التنبؤ الآن 🤷',
            'ركز واسأل مرة أخرى 🎯',
            'من الأفضل عدم إخبارك الآن 🤐',
            'لا أستطيع التنبؤ بذلك 🔮',
            
            // إجابات سلبية
            'لا أعتقد ذلك ❌',
            'إجابتي هي لا 🚫',
            'مصادري تقول لا 📰',
            'التوقعات ليست جيدة 📉',
            'مشكوك فيه جداً 🤨',
            'لا 😔',
            'لا تعتمد على ذلك 🚷',
            'إجابتي هي لا بشكل قاطع 🛑',
            'الاحتمال ضعيف جداً 📊'
        ];
        
        const response = responses[Math.floor(Math.random() * responses.length)];
        
        // تحديد اللون حسب نوع الإجابة
        let color = '#FFD700';
        if (response.includes('نعم') || response.includes('✅') || response.includes('👍') || response.includes('💯')) {
            color = '#00FF00';
        } else if (response.includes('لا') || response.includes('❌') || response.includes('🚫') || response.includes('🛑')) {
            color = '#FF0000';
        }
        
        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle('🔮 الكرة السحرية')
            .addFields(
                {
                    name: '❓ سؤالك',
                    value: question,
                    inline: false
                },
                {
                    name: '🎱 الإجابة',
                    value: response,
                    inline: false
                }
            )
            .setFooter({ text: `سؤال من ${message.author.tag}` })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    },
};
