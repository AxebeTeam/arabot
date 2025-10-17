const { Events } = require('discord.js');
const chalk = require('chalk');

module.exports = {
    name: Events.ClientReady,
    once: true,
    execute(client) {
        console.log(chalk.green(`🚀 البوت ${client.user.tag} جاهز للعمل!`));
        
        // إحصائيات البوت
        console.log(chalk.cyan(`📊 الإحصائيات:`));
        console.log(chalk.white(`   الخوادم: ${client.guilds.cache.size}`));
        console.log(chalk.white(`   المستخدمين: ${client.users.cache.size}`));
        console.log(chalk.white(`   القنوات: ${client.channels.cache.size}`));
    },
};
