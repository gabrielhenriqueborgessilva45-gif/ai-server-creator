
import {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} from "discord.js";

import { config } from "./src/config.js";
import { commands } from "./src/commands.js";
import { generatePlan } from "./src/planner.js";
import { createServerStructure } from "./src/creator.js";
import { createPreview } from "./src/utils.js";

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const pendingPlans = new Map();
const creatingUsers = new Set();

const MAX_PENDING = 5;
const PLAN_EXPIRATION = 10 * 60 * 1000;

const rest = new REST({ version: "10" })
  .setToken(config.discordToken);

async function registerCommands() {
  await rest.put(
    Routes.applicationGuildCommands(
      config.clientId,
      config.guildId
    ),
    { body: commands }
  );

  console.log("Comandos registrados com sucesso.");
}

client.once("ready", async () => {
  console.log(`Bot conectado como ${client.user.tag}`);

  try {
    await registerCommands();
  } catch (error) {
    console.error("Erro ao registrar comandos:", error);
  }
});

client.on("interactionCreate", async interaction => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName !== "criar") return;

      if (interaction.guildId !== config.guildId) {
        return interaction.reply({
          content: "Servidor não autorizado.",
          ephemeral: true
        });
      }

      if (!interaction.memberPermissions?.has(
        PermissionFlagsBits.Administrator
      )) {
        return interaction.reply({
          content: "Você precisa ser administrador.",
          ephemeral: true
        });
      }

      const userId = interaction.user.id;

      if (creatingUsers.has(userId)) {
        return interaction.reply({
          content: "Você já possui uma operação em andamento.",
          ephemeral: true
        });
      }

      if (pendingPlans.size >= MAX_PENDING) {
        return interaction.reply({
          content: "Limite de projetos pendentes atingido.",
          ephemeral: true
        });
      }

      creatingUsers.add(userId);

      await interaction.deferReply({ ephemeral: true });

      try {
        const description = interaction.options.getString(
          "descricao",
          true
        );

        const plan = await generatePlan(description);

        const totalChannels = plan.categories.reduce(
          (total, category) =>
            total + category.channels.length,
          0
        );

        if (
          plan.roles.length > 20 ||
          plan.categories.length > 10 ||
          totalChannels > 30
        ) {
          throw new Error("Limites de criação ultrapassados.");
        }

        pendingPlans.set(userId, {
          plan,
          expiresAt: Date.now() + PLAN_EXPIRATION
        });

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`confirm_${userId}`)
            .setLabel("Confirmar criação")
            .setStyle(ButtonStyle.Success),

          new ButtonBuilder()
            .setCustomId(`cancel_${userId}`)
            .setLabel("Cancelar")
            .setStyle(ButtonStyle.Danger)
        );

        await interaction.editReply({
          content: createPreview(plan),
          components: [row]
        });

      } finally {
        creatingUsers.delete(userId);
      }

      return;
    }

    if (interaction.isButton()) {
      const [action, userId] = interaction.customId.split("_");

      if (!["confirm", "cancel"].includes(action)) return;

      if (interaction.user.id !== userId) {
        return interaction.reply({
          content: "Este projeto pertence a outro usuário.",
          ephemeral: true
        });
      }

      const pending = pendingPlans.get(userId);

      if (!pending || pending.expiresAt < Date.now()) {
        pendingPlans.delete(userId);

        return interaction.update({
          content: "Projeto expirado. Utilize /criar novamente.",
          components: []
        });
      }

      if (action === "cancel") {
        pendingPlans.delete(userId);

        return interaction.update({
          content: "Criação cancelada. Nenhuma alteração realizada.",
          components: []
        });
      }

      if (creatingUsers.has(userId)) {
        return interaction.reply({
          content: "Operação já em andamento.",
          ephemeral: true
        });
      }

      creatingUsers.add(userId);
      pendingPlans.delete(userId);

      await interaction.deferUpdate();

      try {
        const guild = interaction.guild;

        if (!guild || guild.id !== config.guildId) {
          throw new Error("Servidor não autorizado.");
        }

        const result = await createServerStructure(
          guild,
          pending.plan
        );

        await interaction.editReply({
          content:
            `## ✅ Estrutura criada!\n\n` +
            `**Cargos:** ${result.roles}\n` +
            `**Categorias:** ${result.categories}\n` +
            `**Canais:** ${result.channels}`,
          components: []
        });

      } catch (error) {
        console.error("Erro na criação:", error);

        await interaction.editReply({
          content:
            "Ocorreu um erro durante a criação. " +
            "Consulte os registros do bot.",
          components: []
        });

      } finally {
        creatingUsers.delete(userId);
      }
    }

  } catch (error) {
    console.error("Erro na interação:", error);

    const message = "Erro ao processar a solicitação.";

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({
        content: message,
        components: []
      }).catch(() => {});
    } else {
      await interaction.reply({
        content: message,
        ephemeral: true
      }).catch(() => {});
    }
  }
});

client.login(config.discordToken);
