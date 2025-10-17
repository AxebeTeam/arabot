const { Client, GatewayIntentBits, Collection, EmbedBuilder, ActivityType } = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const config = require('./config.json');
const chalk = require('chalk');
const mongoose = require('mongoose');

// إنشاء عميل البوت
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildPresences
    ]
});

// مجموعات الأوامر والأحداث
client.commands = new Collection();
client.cooldowns = new Collection();
client.config = config;

// تحميل الأوامر
const commandsPath = path.join(__dirname, 'commands');
if (fs.existsSync(commandsPath)) {
    const commandFolders = fs.readdirSync(commandsPath);
    
    for (const folder of commandFolders) {
        const folderPath = path.join(commandsPath, folder);
        if (fs.statSync(folderPath).isDirectory()) {
            const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));
            
            for (const file of commandFiles) {
                const filePath = path.join(folderPath, file);
                const command = require(filePath);
                
                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                    console.log(chalk.green(`✅ تم تحميل الأمر: ${command.data.name}`));
                } else {
                    console.log(chalk.yellow(`⚠️ الأمر في ${filePath} يفتقد إلى خاصية "data" أو "execute" المطلوبة.`));
                }
            }
        }
    }
}

// تحميل الأحداث
const eventsPath = path.join(__dirname, 'events');
if (fs.existsSync(eventsPath)) {
    const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));
    
    for (const file of eventFiles) {
        const filePath = path.join(eventsPath, file);
        const event = require(filePath);
        
        if (event.once) {
            client.once(event.name, (...args) => event.execute(...args));
        } else {
            client.on(event.name, (...args) => event.execute(...args));
        }
        console.log(chalk.blue(`📡 تم تحميل الحدث: ${event.name}`));
    }
}

// الاتصال بقاعدة البيانات
async function connectDatabase() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || config.database.mongodb_uri);
        console.log(chalk.green('🗄️ تم الاتصال بقاعدة البيانات بنجاح'));
    } catch (error) {
        console.log(chalk.red('❌ فشل في الاتصال بقاعدة البيانات:'), error);
    }
}

// حدث الاستعداد
client.once('ready', async () => {
    console.log(chalk.cyan(`
╔══════════════════════════════════════╗
║            🍒 بوت كرز 🍒            ║
║        أفضل بوت ديسكورد عربي        ║
╠══════════════════════════════════════╣
║ الاسم: ${client.user.tag.padEnd(25)} ║
║ الخوادم: ${client.guilds.cache.size.toString().padEnd(23)} ║
║ المستخدمين: ${client.users.cache.size.toString().padEnd(19)} ║
╚══════════════════════════════════════╝
    `));
    
    // تعيين حالة البوت
    const activities = [
        { name: 'كرز | أفضل بوت عربي', type: ActivityType.Playing },
        { name: `${client.guilds.cache.size} خادم`, type: ActivityType.Watching },
        { name: 'اكتب !help للمساعدة', type: ActivityType.Listening }
    ];
    
    let activityIndex = 0;
    setInterval(() => {
        client.user.setActivity(activities[activityIndex]);
        activityIndex = (activityIndex + 1) % activities.length;
    }, 30000);
    
    await connectDatabase();
});

// معالجة الرسائل
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    
    const prefix = process.env.BOT_PREFIX || config.bot.prefix;
    if (!message.content.startsWith(prefix)) return;
    
    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    
    const command = client.commands.get(commandName) || 
                   client.commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName));
    
    if (!command) return;
    
    // نظام التبريد
    const { cooldowns } = client;
    if (!cooldowns.has(command.data.name)) {
        cooldowns.set(command.data.name, new Collection());
    }
    
    const now = Date.now();
    const timestamps = cooldowns.get(command.data.name);
    const cooldownAmount = (command.cooldown || 3) * 1000;
    
    if (timestamps.has(message.author.id)) {
        const expirationTime = timestamps.get(message.author.id) + cooldownAmount;
        
        if (now < expirationTime) {
            const timeLeft = (expirationTime - now) / 1000;
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('⏳ تبريد الأمر')
                .setDescription(`يرجى الانتظار ${timeLeft.toFixed(1)} ثانية قبل استخدام هذا الأمر مرة أخرى.`)
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
    }
    
    timestamps.set(message.author.id, now);
    setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);
    
    // تنفيذ الأمر
    try {
        await command.execute(message, args, client);
        
        // تحديث إحصائيات استخدام الأوامر للتحديات
        await updateCommandUsage(message.author.id);
        
    } catch (error) {
        console.error(chalk.red('❌ خطأ في تنفيذ الأمر:'), error);
        
        const errorEmbed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('❌ خطأ في تنفيذ الأمر')
            .setDescription('حدث خطأ أثناء تنفيذ هذا الأمر.')
            .setTimestamp();
        
        message.reply({ embeds: [errorEmbed] });
    }
});

// معالجة الأخطاء
process.on('unhandledRejection', error => {
    console.error(chalk.red('Unhandled promise rejection:'), error);
});

process.on('uncaughtException', error => {
    console.error(chalk.red('Uncaught exception:'), error);
    process.exit(1);
});

// دالة تحديث استخدام الأوامر للتحديات
async function updateCommandUsage(userId) {
    try {
        const User = require('./models/User');
        
        let userData = await User.findOne({ userId: userId });
        if (!userData) return;
        
        // تحديث عداد الأوامر العام
        userData.commandsUsed += 1;
        
        // تحديث إحصائيات التحديات اليومية
        if (!userData.challenges) userData.challenges = {};
        if (!userData.challenges.dailyStats) userData.challenges.dailyStats = {};
        
        const now = new Date();
        const lastReset = userData.challenges.dailyStats.lastReset || new Date(0);
        
        // إعادة تعيين الإحصائيات اليومية إذا مر يوم جديد
        if (now.toDateString() !== lastReset.toDateString()) {
            userData.challenges.dailyStats = {
                messagesCount: 0,
                commandsUsed: 0,
                gamblingWins: 0,
                investmentsMade: 0,
                lastReset: now
            };
        }
        
        userData.challenges.dailyStats.commandsUsed += 1;
        
        await userData.save();
        
    } catch (error) {
        console.error('خطأ في تحديث استخدام الأوامر:', error);
    }
}

// تسجيل الدخول
client.login(process.env.DISCORD_TOKEN);
