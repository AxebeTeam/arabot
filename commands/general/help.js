const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'help',
        description: 'يعرض قائمة الأوامر المتاحة',
        usage: 'help [اسم الأمر]',
        category: 'عام'
    },
    aliases: ['مساعدة', 'اوامر', 'commands'],
    cooldown: 5,
    async execute(message, args, client) {
        const { commands } = client;
        
        if (args.length) {
            const commandName = args[0].toLowerCase();
            const command = commands.get(commandName) || commands.find(c => c.aliases && c.aliases.includes(commandName));
            
            if (!command) {
                const embed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ أمر غير موجود')
                    .setDescription(`لا يوجد أمر بالاسم \`${commandName}\``)
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
            
            const commandEmbed = new EmbedBuilder()
                .setColor(client.config.bot.color)
                .setTitle(`📖 معلومات الأمر: ${command.data.name}`)
                .addFields(
                    { name: '📝 الوصف', value: command.data.description || 'لا يوجد وصف', inline: false },
                    { name: '🔧 الاستخدام', value: `\`${client.config.bot.prefix}${command.data.usage}\``, inline: false },
                    { name: '📂 الفئة', value: command.data.category || 'غير محدد', inline: true },
                    { name: '⏱️ التبريد', value: `${command.cooldown || 3} ثانية`, inline: true }
                )
                .setTimestamp();
            
            if (command.aliases) {
                commandEmbed.addFields({ 
                    name: '🔗 الأسماء البديلة', 
                    value: command.aliases.map(alias => `\`${alias}\``).join(', '), 
                    inline: false 
                });
            }
            
            return message.reply({ embeds: [commandEmbed] });
        }
        
        // تجميع الأوامر حسب الفئة
        const categories = {};
        commands.forEach(command => {
            const category = command.data.category || 'أخرى';
            if (!categories[category]) categories[category] = [];
            categories[category].push(command);
        });
        
        const mainEmbed = new EmbedBuilder()
            .setColor(client.config.bot.color)
            .setTitle('🍒 كرز - قائمة الأوامر')
            .setDescription(`مرحباً! أنا **كرز**، أفضل بوت ديسكورد عربي 🚀\n\n**البادئة:** \`${client.config.bot.prefix}\`\n**عدد الأوامر:** \`${commands.size}\`\n\nاستخدم القائمة أدناه لاستكشاف الأوامر حسب الفئة`)
            .addFields(
                { name: '📊 الإحصائيات', value: `الخوادم: \`${client.guilds.cache.size}\`\nالمستخدمين: \`${client.users.cache.size}\``, inline: true },
                { name: '🔗 الروابط المفيدة', value: '[دعوة البوت](https://discord.com/api/oauth2/authorize?client_id=YOUR_BOT_ID&permissions=8&scope=bot)\n[خادم الدعم](https://discord.gg/support)', inline: true }
            )
            .setThumbnail(client.user.displayAvatarURL())
            .setFooter({ text: `طلب من ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        // إنشاء قائمة الفئات
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('help_categories')
            .setPlaceholder('اختر فئة لعرض أوامرها')
            .addOptions(
                Object.keys(categories).map(category => ({
                    label: category,
                    description: `عرض أوامر فئة ${category} (${categories[category].length} أمر)`,
                    value: category,
                    emoji: getCategoryEmoji(category)
                }))
            );
        
        const row = new ActionRowBuilder().addComponents(selectMenu);
        
        const reply = await message.reply({ 
            embeds: [mainEmbed], 
            components: [row] 
        });
        
        // معالج التفاعل مع القائمة
        const collector = reply.createMessageComponentCollector({ 
            time: 60000 
        });
        
        collector.on('collect', async interaction => {
            if (interaction.user.id !== message.author.id) {
                return interaction.reply({ 
                    content: 'هذه القائمة ليست لك!', 
                    ephemeral: true 
                });
            }
            
            const selectedCategory = interaction.values[0];
            const categoryCommands = categories[selectedCategory];
            
            const categoryEmbed = new EmbedBuilder()
                .setColor(client.config.bot.color)
                .setTitle(`${getCategoryEmoji(selectedCategory)} أوامر فئة: ${selectedCategory}`)
                .setDescription(
                    categoryCommands.map(cmd => 
                        `**${client.config.bot.prefix}${cmd.data.name}** - ${cmd.data.description}`
                    ).join('\n')
                )
                .setFooter({ text: `${categoryCommands.length} أمر في هذه الفئة` })
                .setTimestamp();
            
            await interaction.update({ embeds: [categoryEmbed] });
        });
        
        collector.on('end', () => {
            const disabledRow = new ActionRowBuilder()
                .addComponents(selectMenu.setDisabled(true));
            reply.edit({ components: [disabledRow] }).catch(() => {});
        });
    },
};

function getCategoryEmoji(category) {
    const emojis = {
        'عام': '📋',
        'إدارة': '🛡️',
        'اقتصاد': '💰',
        'ترفيه': '🎮',
        'موسيقى': '🎵',
        'أخرى': '📦'
    };
    return emojis[category] || '📦';
}
