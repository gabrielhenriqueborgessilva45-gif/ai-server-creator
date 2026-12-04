
export function createPreview(plan) {
  const roles = plan.roles
    .map(role => `• ${role.name}`)
    .join("\n") || "Nenhum cargo";

  const categories = plan.categories
    .map(category => {
      const channels = category.channels
        .map(channel =>
          `  ${channel.type === "voice" ? "🔊" : "#"} ${channel.name}`
        )
        .join("\n");

      return `📁 **${category.name}**\n${channels || "  Sem canais"}`;
    })
    .join("\n\n");

  return [
    `## 📋 Projeto: ${plan.serverName}`,
    plan.description,
    "",
    `**Cargos (${plan.roles.length})**`,
    roles,
    "",
    "**Categorias e canais**",
    categories
  ].join("\n").slice(0, 1900);
}
