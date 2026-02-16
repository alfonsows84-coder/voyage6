
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function extractFlightInfoFromImage(base64ImageData: string): Promise<any> {
  const parts = base64ImageData.split(',');
  if (parts.length < 2) throw new Error("Formato de imagen inválido");
  
  const mimeType = parts[0].split(':')[1].split(';')[0];
  const base64Data = parts[1];

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        {
          text: "Analiza esta imagen (billete, tarjeta de embarque o confirmación) y extrae la información del vuelo. IMPORTANTE: Si hay varios pasajeros, extráelos todos en el array 'passengerSeats'. Devuelve un JSON con los campos: airline, flightNumber, origin, originIata, destination, destIata, departureDate (YYYY-MM-DD), departureTime (HH:mm), arrivalTime (HH:mm), gate, passengerSeats (array de objetos {name, seat}), confirmationCode. Si no encuentras algún dato, déjalo como null.",
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          airline: { type: Type.STRING },
          flightNumber: { type: Type.STRING },
          origin: { type: Type.STRING },
          originIata: { type: Type.STRING },
          destination: { type: Type.STRING },
          destIata: { type: Type.STRING },
          departureDate: { type: Type.STRING },
          departureTime: { type: Type.STRING },
          arrivalTime: { type: Type.STRING },
          gate: { type: Type.STRING },
          passengerSeats: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                seat: { type: Type.STRING }
              }
            }
          },
          confirmationCode: { type: Type.STRING },
        }
      }
    },
  });

  return JSON.parse(response.text || '{}');
}

export async function generateDestinationImage(destination: string): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `A professional, cinematic travel photography shot of ${destination}. High resolution, 4k, vibrant colors, iconic landmarks or representative landscape, no text, no people, masterpiece, architectural or natural beauty.`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9"
        }
      },
    });

    const candidate = response.candidates?.[0];
    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Error generating image:", error);
    return null;
  }
}

export async function generateActivityImage(location: string, title: string): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `A small, beautiful travel photography thumbnail of ${title} in ${location}. Focus on architectural details or atmospheric scenery. No text. 1:1 aspect ratio style.`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      },
    });

    const candidate = response.candidates?.[0];
    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    return null;
  }
}

export async function parseItineraryFromText(destination: string, rawText: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analiza el siguiente texto y extrae un itinerario para un viaje a ${destination}. Organízalo por días. 
    Texto: "${rawText}"
    
    Responde exclusivamente en formato JSON siguiendo el esquema.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            day: { type: Type.INTEGER },
            date: { type: Type.STRING },
            activities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING },
                  title: { type: Type.STRING },
                  location: { type: Type.STRING },
                  notes: { type: Type.STRING },
                },
                required: ["time", "title"]
              }
            }
          },
          required: ["day", "activities"]
        }
      }
    }
  });

  return JSON.parse(response.text || '[]');
}

export async function getItineraryGrounding(destination: string, activities: string[]) {
  // Mejora para obtener links directos de mapas
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Busca en Google Maps y proporciona el link directo para cada uno de estos lugares en ${destination}: ${activities.join(", ")}.`,
    config: {
      tools: [{ googleMaps: {} }],
    },
  });

  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  return chunks.filter((c: any) => c.maps).map((c: any) => ({
    title: c.maps.title,
    uri: c.maps.uri
  }));
}

export async function suggestItinerary(destination: string, days: number) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Crea un itinerario detallado de ${days} días para un viaje a ${destination}. Incluye lugares emblemáticos. Responde exclusivamente en formato JSON.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            day: { type: Type.INTEGER },
            date: { type: Type.STRING },
            activities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING },
                  title: { type: Type.STRING },
                  location: { type: Type.STRING },
                  notes: { type: Type.STRING },
                },
                required: ["time", "title"]
              }
            }
          },
          required: ["day", "activities"]
        }
      }
    }
  });

  return JSON.parse(response.text || '[]');
}

export async function suggestPackingList(destination: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Lista de cosas para llevar en la maleta a ${destination}. Clasifícalo en categorías. Responde en JSON.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            category: { type: Type.STRING },
          },
          required: ["text", "category"]
        }
      }
    }
  });
  return JSON.parse(response.text || '[]');
}

export async function suggestTodoList(destination: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Lista de cosas que hacer ANTES de viajar a ${destination} (visas, seguros, reservas). Responde en JSON.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            category: { type: Type.STRING },
          },
          required: ["text", "category"]
        }
      }
    }
  });
  return JSON.parse(response.text || '[]');
}
