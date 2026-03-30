require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  EmbedBuilder,
  Events
} = require('discord.js');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.DirectMessages],
});

client.once(Events.ClientReady, () => {
  console.log(`✅ מחובר בתור ${client.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {

  // פקודת /יציאה
  if (interaction.isChatInputCommand() && interaction.commandName === 'יציאה') {
    await interaction.deferReply({ ephemeral: true }); // <-- Added
    const button = new ButtonBuilder()
      .setCustomId('vacation_button')
      .setLabel('📋 יציאה לחופשה')
      .setStyle(ButtonStyle.Primary);
    const row = new ActionRowBuilder().addComponents(button);
    await interaction.editReply({
      content: 'לחץ על הכפתור כדי למלא טופס יציאה:',
      components: [row]
    });
  }

  // לחיצה על כפתור -> פתיחת טופס
  if (interaction.isButton() && interaction.customId === 'vacation_button') {
    const modal = new ModalBuilder()
      .setCustomId('vacation_modal')
      .setTitle('יציאה');

    const reason = new TextInputBuilder()
      .setCustomId('reason')
      .setLabel('סיבה')
      .setStyle(TextInputStyle.Paragraph);

    const start = new TextInputBuilder()
      .setCustomId('start')
      .setLabel('תאריך יציאה')
      .setStyle(TextInputStyle.Short);

    const end = new TextInputBuilder()
      .setCustomId('end')
      .setLabel('תאריך חזרה')
      .setStyle(TextInputStyle.Short);

    modal.addComponents(
      new ActionRowBuilder().addComponents(reason),
      new ActionRowBuilder().addComponents(start),
      new ActionRowBuilder().addComponents(end)
    );

    await interaction.showModal(modal);
  }

  // שליחת הטופס
  if (interaction.isModalSubmit() && interaction.customId === 'vacation_modal') {
    await interaction.deferReply({ ephemeral: true }); // <-- Added

    const reason = interaction.fields.getTextInputValue('reason');
    const start = interaction.fields.getTextInputValue('start');
    const end = interaction.fields.getTextInputValue('end');

    const embed = new EmbedBuilder()
      .setColor('Yellow')
      .setTitle('📋 בקשת יציאה לחופשה')
      .addFields(
        { name: '👤 משתמש', value: `<@${interaction.user.id}>` },
        { name: '📝 סיבה', value: reason },
        { name: '📅 יציאה', value: start },
        { name: '📅 חזרה', value: end },
        { name: '📊 סטטוס', value: '⏳ ממתין לאישור' }
      )
      .setTimestamp();

    const approveBtn = new ButtonBuilder()
      .setCustomId(`approve_${interaction.user.id}`)
      .setLabel('אישור')
      .setStyle(ButtonStyle.Success);

    const rejectBtn = new ButtonBuilder()
      .setCustomId(`reject_${interaction.user.id}`)
      .setLabel('דחייה')
      .setStyle(ButtonStyle.Danger);

    const row = new ActionRowBuilder().addComponents(approveBtn, rejectBtn);

    const channel = interaction.guild.channels.cache.get(process.env.CHANNEL_ID);
    if (channel) await channel.send({ embeds: [embed], components: [row] });

    await interaction.editReply({ content: '✅ נשלח!' }); // <-- Changed reply -> editReply
  }

  // אישור / דחייה
  if (interaction.isButton() && (interaction.customId.startsWith('approve_') || interaction.customId.startsWith('reject_'))) {
    await interaction.deferReply({ ephemeral: true }); // <-- Added

    const isApprove = interaction.customId.startsWith('approve_');
    const userId = interaction.customId.split('_')[1];

    const message = interaction.message;
    const embed = EmbedBuilder.from(message.embeds[0]);

    embed.setColor(isApprove ? 'Green' : 'Red');
    embed.data.fields.find(f => f.name === '📊 סטטוס').value =
      isApprove ? `✅ אושר ע"י <@${interaction.user.id}>` : `❌ נדחה ע"י <@${interaction.user.id}>`;

    await message.edit({ embeds: [embed], components: [] });

    try {
      const user = await client.users.fetch(userId);
      await user.send(
        isApprove
          ? '✅ הבקשה שלך לחופשה אושרה!'
          : '❌ הבקשה שלך לחופשה נדחתה.'
      );
    } catch (e) {}

    await interaction.editReply({ content: 'בוצע ✅' }); // <-- Changed reply -> editReply
  }
});

client.login(process.env.TOKEN);