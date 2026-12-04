
import { SlashCommandBuilder } from "discord.js";

export const commands = [
  new SlashCommandBuilder()
    .setName("criar")
    .setDescription("Cria um servidor utilizando inteligência artificial.")
    .addStringOption(option =>
      option
        .setName("descricao")
        .setDescription("Descreva o servidor que deseja criar.")
        .setRequired(true)
        .setMaxLength(1000)
    )
    .toJSON()
];
