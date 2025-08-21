import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || ""
});

export interface DroughtAnalysis {
  spi: number;
  severity: string;
  rainfall: number;
  ndviChange: number;
  populationAffected: number;
  recommendations: string[];
}

export async function analyzeDroughtConditions(
  countyName: string,
  satelliteData: any[],
  language = "en"
): Promise<DroughtAnalysis> {
  const prompt = `Analyze drought conditions for ${countyName} County, Kenya based on the following satellite data. 
  Provide analysis in ${language === "sw" ? "Swahili" : language === "ki" ? "Kikuyu" : language === "luo" ? "Luo" : "English"}.
  
  Satellite Data: ${JSON.stringify(satelliteData)}
  
  Please provide analysis in JSON format with these fields:
  - spi: Standardized Precipitation Index (number between -3 and 3)
  - severity: drought severity level (normal, moderate, severe, extreme)
  - rainfall: recent rainfall in mm
  - ndviChange: vegetation change percentage
  - populationAffected: estimated population affected
  - recommendations: array of actionable recommendations
  `;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert in drought monitoring and satellite data analysis for Kenya. 
          Provide accurate, actionable insights for disaster management teams. 
          Use culturally appropriate language and consider local context.`
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 800
    });

    const analysis = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      spi: analysis.spi || -1.5,
      severity: analysis.severity || "moderate",
      rainfall: analysis.rainfall || 0,
      ndviChange: analysis.ndviChange || -10,
      populationAffected: analysis.populationAffected || 0,
      recommendations: analysis.recommendations || []
    };
  } catch (error) {
    console.error("OpenAI analysis error:", error);
    throw new Error("Failed to analyze drought conditions");
  }
}

export async function generateReport(
  countyName: string,
  data: any,
  language = "en"
): Promise<string> {
  const prompt = `Generate a comprehensive drought monitoring report for ${countyName} County, Kenya.
  Language: ${language === "sw" ? "Swahili" : language === "ki" ? "Kikuyu" : language === "luo" ? "Luo" : "English"}
  
  Data: ${JSON.stringify(data)}
  
  Include:
  1. Executive Summary
  2. Current Conditions
  3. Risk Assessment
  4. Recommendations
  5. Next Steps
  
  Format as a professional report suitable for NDMA and humanitarian organizations.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a disaster management expert creating reports for Kenya's National Drought Management Authority."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 1500
    });

    return response.choices[0].message.content || "";
  } catch (error) {
    console.error("Report generation error:", error);
    throw new Error("Failed to generate report");
  }
}

export async function processChatMessage(
  message: string,
  context: any[],
  language = "en"
): Promise<string> {
  const prompt = `User query about Kenya disaster monitoring: "${message}"
  
  Context (satellite data, alerts, etc.): ${JSON.stringify(context)}
  
  Respond in ${language === "sw" ? "Swahili" : language === "ki" ? "Kikuyu" : language === "luo" ? "Luo" : "English"}.
  
  Provide helpful, accurate information about:
  - Drought conditions and risk levels
  - Satellite data interpretation
  - County-specific information
  - Actionable recommendations
  
  Keep responses concise but informative.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an AI assistant specialized in Kenya's disaster monitoring and early warning systems. 
          You have access to real-time satellite data from CHIRPS, Sentinel missions, and other sources.
          Provide accurate, culturally sensitive responses that help with disaster preparedness and response.`
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 500
    });

    return response.choices[0].message.content || "I'm sorry, I couldn't process your request.";
  } catch (error) {
    console.error("Chat processing error:", error);
    return "I'm experiencing technical difficulties. Please try again.";
  }
}
