
import OpenAI from "openai";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import { config } from "./config.js";

const openai = new OpenAI({
  apiKey: config.openaiApiKey
});

const ServerPlan = z.object({
  serverName: z.string(),
  description: z.string(),

  roles: z.array(
    z.object({
      name: z.string(),
      color: z.string()
    })
  ),

  categories: z.array(
    z.object({
      name: z.string(),

      channels: z.array(
        z.object({
          name: z.string(),
          type: z.enum(["text", "voice"])
        })
      )
    })
  )
});

export async function generatePlan(description) {
  const response = await openai.responses.parse({
    model: config.openaiModel,

    instructions: `
Você é o AI Server Creator, especialista em
criação e organização de servidores Discord.

Sua tarefa é interpretar a descrição do usuário
e elaborar uma estrutura completa.

REGRAS:
- Responda em português.
- Crie cargos coerentes.
- Organize categorias e canais.
- Utilize nomes claros.
- Não crie permissões administrativas.
- Não ultrapasse 20 cargos.
- Não ultrapasse 10 categorias.
- Não ultrapasse 30 canais.
- Utilize cores hexadecimais.
- Não crie canais duplicados.
- Não invente informações desnecessárias.
`,

    input: description,

    text: {
      format: zodTextFormat(ServerPlan, "server_plan")
    }
  });

  if (!response.output_parsed) {
    throw new Error("A IA não gerou um projeto válido.");
  }

  return response.output_parsed;
}
