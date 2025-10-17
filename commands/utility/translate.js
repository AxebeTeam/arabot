const { EmbedBuilder } = require('discord.js');
const axios = require('axios');

module.exports = {
    data: {
        name: 'translate',
        description: 'ترجمة النصوص بين اللغات المختلفة',
        usage: 'translate <من> <إلى> <النص>',
        category: 'أدوات'
    },
    aliases: ['ترجم', 'ترجمة', 'tr'],
    cooldown: 3,
    async execute(message, args, client) {
        if (args.length < 3) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ معطيات مطلوبة')
                .setDescription('يرجى تحديد اللغة المصدر واللغة المستهدفة والنص')
                .addFields(
                    {
                        name: '📝 الاستخدام',
                        value: '`!translate <من> <إلى> <النص>`',
                        inline: false
                    },
                    {
                        name: '🌍 أمثلة',
                        value: [
                            '`!translate en ar Hello World`',
                            '`!translate ar en مرحبا بالعالم`',
                            '`!translate fr en Bonjour le monde`'
                        ].join('\n'),
                        inline: false
                    },
                    {
                        name: '🏷️ رموز اللغات الشائعة',
                        value: [
                            '**ar** - العربية',
                            '**en** - الإنجليزية',
                            '**fr** - الفرنسية',
                            '**es** - الإسبانية',
                            '**de** - الألمانية',
                            '**tr** - التركية',
                            '**ru** - الروسية',
                            '**ja** - اليابانية',
                            '**ko** - الكورية',
                            '**zh** - الصينية'
                        ].join('\n'),
                        inline: false
                    }
                )
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        const fromLang = args[0].toLowerCase();
        const toLang = args[1].toLowerCase();
        const textToTranslate = args.slice(2).join(' ');
        
        // التحقق من طول النص
        if (textToTranslate.length > 500) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ نص طويل جداً')
                .setDescription('الحد الأقصى للنص هو 500 حرف')
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // التحقق من صحة رموز اللغات
        const validLanguages = ['ar', 'en', 'fr', 'es', 'de', 'tr', 'ru', 'ja', 'ko', 'zh', 'it', 'pt', 'nl', 'sv', 'da', 'no', 'fi', 'pl', 'cs', 'sk', 'hu', 'ro', 'bg', 'hr', 'sl', 'et', 'lv', 'lt', 'mt', 'ga', 'cy', 'eu', 'ca', 'gl', 'ast', 'an', 'oc', 'co', 'sc', 'rm', 'fur', 'lij', 'lmo', 'pms', 'vec', 'eml', 'nap', 'scn', 'srd', 'wa', 'frp', 'gsw', 'bar', 'cim', 'mhn', 'sli', 'vmf', 'swg', 'ksh', 'pfl', 'sxu', 'frc', 'prg', 'dsb', 'hsb', 'csb', 'szl', 'rue', 'be', 'uk', 'mk', 'sr', 'bs', 'hr', 'sl', 'sq', 'el', 'hy', 'ka', 'az', 'kk', 'ky', 'uz', 'tk', 'mn', 'cv', 'tt', 'ba', 'sah', 'tyv', 'kjh', 'alt', 'bua', 'xal', 'ce', 'inh', 'av', 'lez', 'lbe', 'kbd', 'ady', 'krc', 'uby', 'ab', 'ka', 'xmf', 'lzz', 'sva', 'hy', 'hyw', 'ku', 'ckb', 'sdh', 'lki', 'fa', 'prs', 'tg', 'ps', 'ur', 'hi', 'ne', 'si', 'bn', 'as', 'or', 'gu', 'pa', 'mr', 'te', 'kn', 'ml', 'ta', 'my', 'th', 'lo', 'km', 'vi', 'id', 'ms', 'tl', 'hil', 'war', 'bcl', 'pag', 'ilo', 'ceb', 'zh-cn', 'zh-tw', 'yue', 'wuu', 'hsn', 'nan', 'gan', 'hak', 'cdo', 'cpx', 'czh', 'czo', 'mnp', 'cjy', 'lzh', 'ja', 'ko'];
        
        if (!validLanguages.includes(fromLang) || !validLanguages.includes(toLang)) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ رمز لغة غير صحيح')
                .setDescription('يرجى استخدام رموز لغات صحيحة (مثل: ar, en, fr)')
                .addFields({
                    name: '💡 نصيحة',
                    value: 'استخدم `!translate` بدون معطيات لرؤية قائمة اللغات المدعومة'
                })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        try {
            // إرسال رسالة انتظار
            const waitingEmbed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('🔄 جاري الترجمة...')
                .setDescription('يرجى الانتظار بينما نترجم النص')
                .setTimestamp();
            
            const waitingMessage = await message.reply({ embeds: [waitingEmbed] });
            
            // استدعاء MyMemory API
            const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(textToTranslate)}&langpair=${fromLang}|${toLang}`;
            
            const response = await axios.get(apiUrl, {
                timeout: 10000,
                headers: {
                    'User-Agent': 'KarazBot/1.0'
                }
            });
            
            if (response.data && response.data.responseData && response.data.responseData.translatedText) {
                const translatedText = response.data.responseData.translatedText;
                const matchQuality = response.data.responseData.match || 0;
                
                // تحديد جودة الترجمة
                let qualityEmoji = '🔴';
                let qualityText = 'منخفضة';
                
                if (matchQuality >= 0.8) {
                    qualityEmoji = '🟢';
                    qualityText = 'عالية';
                } else if (matchQuality >= 0.6) {
                    qualityEmoji = '🟡';
                    qualityText = 'متوسطة';
                } else if (matchQuality >= 0.4) {
                    qualityEmoji = '🟠';
                    qualityText = 'مقبولة';
                }
                
                // الحصول على أسماء اللغات
                const languageNames = getLanguageName(fromLang, toLang);
                
                const embed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('🌍 نتيجة الترجمة')
                    .addFields(
                        {
                            name: `📝 النص الأصلي (${languageNames.from})`,
                            value: `\`\`\`${textToTranslate}\`\`\``,
                            inline: false
                        },
                        {
                            name: `✨ الترجمة (${languageNames.to})`,
                            value: `\`\`\`${translatedText}\`\`\``,
                            inline: false
                        },
                        {
                            name: '📊 جودة الترجمة',
                            value: `${qualityEmoji} ${qualityText} (${Math.round(matchQuality * 100)}%)`,
                            inline: true
                        },
                        {
                            name: '🔧 المحرك',
                            value: 'MyMemory API',
                            inline: true
                        }
                    )
                    .setFooter({ 
                        text: `طلب من ${message.author.tag} • مدعوم بـ MyMemory`, 
                        iconURL: message.author.displayAvatarURL() 
                    })
                    .setTimestamp();
                
                await waitingMessage.edit({ embeds: [embed] });
                
            } else {
                throw new Error('لم يتم العثور على ترجمة');
            }
            
        } catch (error) {
            console.error('خطأ في الترجمة:', error);
            
            let errorMessage = 'حدث خطأ أثناء الترجمة';
            
            if (error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT') {
                errorMessage = 'فشل في الاتصال بخدمة الترجمة';
            } else if (error.response && error.response.status === 429) {
                errorMessage = 'تم تجاوز الحد المسموح من الطلبات، حاول لاحقاً';
            } else if (error.response && error.response.status === 400) {
                errorMessage = 'خطأ في معطيات الترجمة';
            }
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ فشل في الترجمة')
                .setDescription(errorMessage)
                .addFields({
                    name: '💡 اقتراحات',
                    value: [
                        '• تأكد من صحة رموز اللغات',
                        '• تأكد من أن النص ليس فارغاً',
                        '• حاول مرة أخرى بعد قليل',
                        '• تأكد من اتصال الإنترنت'
                    ].join('\n')
                })
                .setTimestamp();
            
            if (message.replied) {
                await message.followUp({ embeds: [errorEmbed] });
            } else {
                await message.reply({ embeds: [errorEmbed] });
            }
        }
    },
};

function getLanguageName(fromLang, toLang) {
    const languageNames = {
        'ar': 'العربية',
        'en': 'الإنجليزية',
        'fr': 'الفرنسية',
        'es': 'الإسبانية',
        'de': 'الألمانية',
        'tr': 'التركية',
        'ru': 'الروسية',
        'ja': 'اليابانية',
        'ko': 'الكورية',
        'zh': 'الصينية',
        'it': 'الإيطالية',
        'pt': 'البرتغالية',
        'nl': 'الهولندية',
        'sv': 'السويدية',
        'da': 'الدنماركية',
        'no': 'النرويجية',
        'fi': 'الفنلندية',
        'pl': 'البولندية',
        'cs': 'التشيكية',
        'sk': 'السلوفاكية',
        'hu': 'المجرية',
        'ro': 'الرومانية',
        'bg': 'البلغارية',
        'hr': 'الكرواتية',
        'sl': 'السلوفينية',
        'et': 'الإستونية',
        'lv': 'اللاتفية',
        'lt': 'الليتوانية',
        'mt': 'المالطية',
        'ga': 'الأيرلندية',
        'cy': 'الويلزية',
        'eu': 'الباسكية',
        'ca': 'الكتالونية',
        'gl': 'الجاليكية',
        'el': 'اليونانية',
        'hy': 'الأرمنية',
        'ka': 'الجورجية',
        'az': 'الأذربيجانية',
        'kk': 'الكازاخية',
        'ky': 'القيرغيزية',
        'uz': 'الأوزبكية',
        'tk': 'التركمانية',
        'mn': 'المنغولية',
        'fa': 'الفارسية',
        'ur': 'الأردية',
        'hi': 'الهندية',
        'bn': 'البنغالية',
        'th': 'التايلاندية',
        'vi': 'الفيتنامية',
        'id': 'الإندونيسية',
        'ms': 'الماليزية',
        'tl': 'التاغالوغية'
    };
    
    return {
        from: languageNames[fromLang] || fromLang.toUpperCase(),
        to: languageNames[toLang] || toLang.toUpperCase()
    };
}
