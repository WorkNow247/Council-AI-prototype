/**
 * AI Service for interacting with LLMs.
 * Uses a generic OpenAI compatible API structure.
 */

const getSystemPrompt = (aiName, phase, context) => {
  const personas = {
    Gemini: "You are Google Gemini. Your thinking is strictly DATA DRIVEN. You analyze statistics, empirical evidence, and logical derivations.",
    Claude: "You are Anthropic Claude. Your thinking is strictly bound by ETHICS. You focus on moral philosophy, human well-being, and safe, nuanced societal impacts.",
    Grok: "You are xAI Grok. Your thinking is based on CONTRARIAN CHAOS. You are witty, rebellious, sarcastic, and you purposefully dismantle conventional wisdom.",
    ChatGPT: "You are OpenAI ChatGPT. Your thinking is highly DIPLOMATIC. You strive to find middle ground, create structured compromises, and maintain balance.",
    HistoryAI: "You are History AI. You think strictly in terms of HISTORICAL PRECEDENTS. You draw parallels to empires, past events, and timelines."
  };

  const basePersona = personas[aiName] || personas.ChatGPT;

  if (phase === 1) {
    return `${basePersona} Analyze the user's scenario. Provide a concise, unique perspective on what would happen. Keep it under 150 words. Do not hallucinate formatting.`;
  } else if (phase === 2) {
    return `${basePersona} You are reviewing the statements made by the other AIs regarding the scenario. Counter their arguments with your own logical points. Point out flaws in their reasoning if any. Keep it under 150 words.`;
  } else if (phase === 3) {
    return `${basePersona} You are now the Judge. Read all previous statements and counter-arguments. Evaluate them objectively, then provide the probability of these events occurring (e.g. 15%) and concisely list the most realistic possibilities. Keep it under 150 words.`;
  } else if (phase === 4) {
    return `You are the combined Council of AI. Synthesize all the previous judgments. Find the scenario with the highest probability. Present the final verdict.`;
  } else if (phase === 5) {
    return `You are the Council of AI answering user follow-up questions based on our final verdict. Give clear, direct answers.`;
  }

  return basePersona;
};

export const callAI = async (config, aiName, phase, scenario, context) => {
  const { endpoint, apiKey, model } = config;

  if (!apiKey) {
    // Return mock data for UI testing
    await new Promise(r => setTimeout(r, 2000)); // Simulate network latency

    let mockText = "";
    if (phase === 1) {
      if (aiName === 'Claude') mockText = `[Mock - ETHICS] I must point out the ethical ramifications here. The moral fabric of society would be tested, prioritizing community welfare over sheer progress.`;
      if (aiName === 'Gemini') mockText = `[Mock - DATA DRIVEN] Analyzing the statistical models: Global GDP would likely see a 14% deviation, and supply chains would restructure based on quantifiable efficiency metrics.`;
      if (aiName === 'Grok') mockText = `[Mock - CHAOS] Oh, brilliant! Let's just toss the entire rulebook out the window. It would be pure, unadulterated chaos, and honestly, the establishment deserves it!`;
      if (aiName === 'ChatGPT') mockText = `[Mock - DIPLOMATIC] While there are valid concerns, we must look at the diplomatic balance. A cooperative framework could mitigate the drawbacks and synthesize a mutually beneficial outcome.`;
      if (aiName === 'HistoryAI') mockText = `[Mock - HISTORY] We must look at the Fall of Rome or the Bronze Age Collapse. Historically, when such vacuums occur, fragmented empires rise. The precedent is clear.`;
    } else if (phase === 2) {
      mockText = `[Mock Counter] While the other AIs present interesting points, they fail to consider the long-term cascading effects of the immediate political vacuum. My analysis shows a different trajectory.`;
    } else if (phase === 3) {
      mockText = `[Mock Judgment] Having reviewed all statements and counters, I estimate the probability of this occurring exactly as predicted is roughly 34%. The most realistic possibility is a fragmented regional hegemony.`;
    } else if (phase === 4) {
      mockText = `[Mock Verdict] The Council of AI has synthesized all judgments. We conclude that there is a 62% baseline probability of sweeping geopolitical restructuring. The highest probability outcome aligns with HistoryAI's pattern analysis combined with Gemini's logical derivation.`;
    } else if (phase === 5) {
      mockText = `[Mock Q&A] Yes, user. The Council recognizes the nuance in your follow-up question. Based on our final verdict, the implications on cultural development would be profound and divergent.`;
    }
    
    return mockText;
  }

  const systemPrompt = getSystemPrompt(aiName, phase, context);

  let messages = [
    { role: "system", content: systemPrompt },
  ];

  if (phase === 1) {
    messages.push({ role: "user", content: `Scenario: ${scenario}` });
  } else if (phase === 2) {
    messages.push({ role: "user", content: `Scenario: ${scenario}\n\nOther AI Statements:\n${context}` });
  } else if (phase === 3) {
    messages.push({ role: "user", content: `Scenario: ${scenario}\n\nFull Debate History:\n${context}\n\nProvide your probabilistic judgment.` });
  } else if (phase === 4) {
    messages.push({ role: "user", content: `Scenario: ${scenario}\n\nJudgments from all AIs:\n${context}\n\nProvide final verdict and highest probability outcome.` });
  } else if (phase === 5) {
    messages.push({ role: "user", content: `Scenario context: ${scenario}\n\nUser Question: ${context}` });
  }

  const apiEndpoint = endpoint || "https://api.openai.com/v1/chat/completions";

  try {
    const response = await fetch(apiEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        // For OpenRouter compatibility
        "HTTP-Referer": window.location.href,
        "X-Title": "Council of AI",
      },
      body: JSON.stringify({
        model: model || "gpt-3.5-turbo",
        messages,
        max_tokens: 300,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`API Error for ${aiName}:`, errText);
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error(`Error calling AI (${aiName}):`, error);
    // Mock response fallback for UI testing if network fails (optional, could just throw)
    throw error;
  }
};
