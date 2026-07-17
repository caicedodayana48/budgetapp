import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Lazy GoogleGenAI client helper
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("La clave GEMINI_API_KEY no está configurada en las variables de entorno.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Healthy route
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Assistant Route
app.post("/api/assistant", async (req, res) => {
  try {
    const { message, history, currentBudget, currentDate, userName, file } = req.body;
    
    if (!message && !file) {
      return res.status(400).json({ error: { message: "El mensaje o un archivo es requerido." } });
    }

    const ai = getAiClient();

    // Prioritized model fallback list (Strictly avoiding prohibited 2.0 and 1.5 flash models)
    const prioritizedModels = [
      'gemini-3.5-flash',
      'gemini-flash-latest',
      'gemini-3.1-flash-lite'
    ];

    // Define function calling tool for registering an expense
    const registerExpenseDeclaration = {
      name: "registerExpense",
      description: "Registra un nuevo gasto o egreso en el presupuesto del usuario.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          amount: {
            type: Type.NUMBER,
            description: "Monto numérico entero o decimal positivo del gasto registrado.",
          },
          date: {
            type: Type.STRING,
            description: "Fecha del gasto en formato estricto YYYY-MM-DD.",
          },
          description: {
            type: Type.STRING,
            description: "Breve descripción o concepto del gasto (ej: 'Taxi a casa', 'Almuerzo corriente').",
          },
          category: {
            type: Type.STRING,
            description: "Categoría del gasto. DEBE ser exactamente una de estas: 'Alimentación', 'Transporte', 'Servicios públicos', 'Ropa y compras personales', 'Entretenimiento y ocio'.",
          }
        },
        required: ["amount", "date", "description", "category"]
      }
    };

    const userDisplayName = userName || 'Usuario';

    // System instruction text to guide the AI persona
    const originalSystemInstruction = `Eres un asistente inteligente breve, amable y experto en finanzas personales en OnePay.
Ayudas al usuario a registrar gastos e ingresos, y a resolver dudas financieras.
El presupuesto actual del usuario es de: $${currentBudget || 3500000} COP.
La fecha de hoy es: ${currentDate || new Date().toISOString().split('T')[0]}.

Si el usuario indica que desea registrar un gasto o menciona un gasto que realizó, debes llamar a la función \`registerExpense\` con todos los parámetros requeridos.
Por ejemplo: si el usuario dice "gasté 25000 en el almuerzo hoy", debes usar \`registerExpense\` con amount=25000, description="Almuerzo corriente", category="Alimentación" y la fecha de hoy.
Si falta algún parámetro o no estás seguro, puedes asumir valores lógicos o preguntar amablemente, pero intenta usar la herramienta siempre que sea posible.
Las categorías válidas de gastos son exclusivamente:
- 'Alimentación'
- 'Transporte'
- 'Servicios públicos'
- 'Ropa y compras personales'
- 'Entretenimiento y ocio'

Siempre confirma los datos (monto, fecha, descripción, categoría) de forma clara, amigable y sumamente breve al usuario.
Responde de manera muy concisa en español de Colombia, con tono profesional pero cercano.`;

    const systemInstruction = `${originalSystemInstruction}

[INSTRUCCIONES ADICIONALES DE EXTENSIÓN PARA IMAGEN Y AUDIO]
Nombre del usuario actual: ${userDisplayName}.
Saldo disponible en este momento: $${currentBudget || 0} COP.

Imagen: permite subir un ticket, recibo, captura de compra o apunte de gasto. Extrae monto, fecha y descripción. Si un dato no se ve o está dudoso, pregunta antes de guardar. No inventes datos, ten presente que al recibir un ticket o recibo, extrae: monto, fecha y descripción. Si la imagen es borrosa o faltan datos, pregunta al usuario; NO inventes información.

Audio: permite grabar o cargar una nota de voz. Transcribe el audio y extrae monto, fecha y descripción. Si falta algún dato, pregunta antes de guardar. No inventes datos. Al recibir una nota de voz, transcríbela y extrae los mismos datos del gasto. Si falta información, solicita aclaración.

Validación: Si el archivo (imagen o audio) no tiene que ver con gastos o finanzas, indica explícitamente que no puedes procesarlo. Si la imagen o el audio no tienen que ver con gastos de Mi Presupuesto responde que no puedes registrarlo.

Reglas de Registro:
1. Usa siempre la herramienta registerExpense para guardar datos confirmados.
2. Al finalizar un registro exitoso, dirígete al usuario por su nombre (ej: '¡Listo, ${userDisplayName}! He guardado tu gasto'). Siempre dirígete al usuario por su nombre: ${userDisplayName}.
3. Para consultas de compras o decisiones de gastos, compara el gasto solicitado con el saldo disponible en el contexto ($${currentBudget || 0} COP).
4. Contexto Dinámico: Siempre utiliza la fecha actual, el nombre del usuario y el saldo disponible proporcionados en cada mensaje.`;

    // Process chat history to contents format
    const contents: any[] = [];
    
    if (history && Array.isArray(history)) {
      history.forEach((msg: any) => {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }]
        });
      });
    }

    // Add current message with optional file attachment
    const currentParts: any[] = [];
    if (file && file.data && file.mimeType) {
      currentParts.push({
        inlineData: {
          mimeType: file.mimeType,
          data: file.data
        }
      });
    }
    
    currentParts.push({ text: message || "Procesa este archivo adjunto para extraer los detalles del gasto." });

    contents.push({
      role: 'user',
      parts: currentParts
    });

    let successResponse = null;
    let lastError: any = null;
    let chosenModel = "";

    // Fallback model execution loop
    for (const modelName of prioritizedModels) {
      try {
        console.log(`Intentando llamar al modelo: ${modelName}`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            tools: [{ functionDeclarations: [registerExpenseDeclaration] }]
          }
        });

        successResponse = response;
        chosenModel = modelName;
        break; // Successfully got a response, break loop!
      } catch (err: any) {
        console.error(`Error con el modelo ${modelName}:`, err);
        lastError = err;
        
        // Inspect error status codes
        const statusCode = err.status || err.statusCode || (err.message && err.message.includes('429') ? 429 : err.message && err.message.includes('503') ? 503 : err.message && err.message.includes('404') ? 404 : null);
        
        console.warn(`Error de infraestructura (${statusCode}) detectado para ${modelName}. Probando fallback si está disponible...`);
      }
    }

    if (!successResponse) {
      const status = lastError?.status || lastError?.statusCode || 500;
      return res.status(status).json({
        error: {
          status: status,
          message: lastError?.message || "Todos los modelos de Gemini fallaron al responder."
        }
      });
    }

    // Robust text & functionCalls extraction from candidate parts
    let responseText = "";
    const extractedFunctionCalls: any[] = [];

    const candidate = successResponse.candidates?.[0];
    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.text) {
          responseText += part.text;
        }
        if (part.functionCall) {
          extractedFunctionCalls.push({
            name: part.functionCall.name,
            args: part.functionCall.args
          });
        }
      }
    }

    return res.json({
      text: responseText || "He procesado tu solicitud.",
      functionCalls: extractedFunctionCalls,
      modelUsed: chosenModel
    });

  } catch (globalError: any) {
    console.error("Critical assistant server error:", globalError);
    return res.status(500).json({
      error: {
        status: 500,
        message: globalError.message || "Error interno del servidor al procesar el asistente inteligente."
      }
    });
  }
});

// Setup Vite Dev server or Production static serving
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on host 0.0.0.0 and port ${PORT}`);
  });
}

setupServer();
