
import { ChannelType } from "discord.js";

export async function createServerStructure(guild, plan) {
  const created = {
    roles: 0,
    categories: 0,
    channels: 0
  };

  // Criar cargos
  for (const roleData of plan.roles) {
    if (
      !roleData.name ||
      roleData.name.length > 100
    ) {
      throw new Error("Nome de cargo inválido.");
    }

    const color = /^#[0-9A-Fa-f]{6}$/.test(roleData.color)
      ? roleData.color
      : "#5865F2";

    await guild.roles.create({
      name: roleData.name,
      color,
      reason: "Criação autorizada pelo AI Server Creator"
    });

    created.roles++;
  }

  // Criar categorias e canais
  for (const categoryData of plan.categories) {
    const category = await guild.channels.create({
      name: categoryData.name,
      type: ChannelType.GuildCategory,
      reason: "Criação autorizada pelo AI Server Creator"
    });

    created.categories++;

    for (const channelData of categoryData.channels) {
      const type = channelData.type === "voice"
        ? ChannelType.GuildVoice
        : ChannelType.GuildText;

      await guild.channels.create({
        name: channelData.name,
        type,
        parent: category.id,
        reason: "Criação autorizada pelo AI Server Creator"
      });

      created.channels++;
    }
  }

  return created;
}
