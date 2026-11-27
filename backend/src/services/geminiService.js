
const OPENROUTER_URL =
    "https://openrouter.ai/api/v1/chat/completions";

// Check quota errors.
// Keep this export name for compatibility with existing controllers.
export const isGeminiQuotaError = (error) => {
    const status = Number(error?.status || error?.code);
    const message = error?.message || "";

    return (
        status === 429 ||
        /quota exceeded|rate limit|RESOURCE_EXHAUSTED/i.test(message)
    );
};

// Check temporary provider errors.
export const isGeminiTemporaryError = (error) => {
    const status = Number(error?.status || error?.code);

    return [408, 500, 502, 503, 504].includes(status);
};

const wait = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

// Extract text from OpenRouter response.
const extractResponseText = (data) => {
    const content = data?.choices?.[0]?.message?.content;

    if (typeof content === "string") {
        return content;
    }

    if (Array.isArray(content)) {
        return content
            .filter((item) => item.type === "text")
            .map((item) => item.text)
            .join("\n");
    }

    throw new Error("Invalid OpenRouter response format");
};

// Main AI generation function.
// Existing controllers can continue using generateAIResponse().
export const generateAIResponse = async (
    prompt,
    jsonMode = false
) => {
    if (!process.env.OPENROUTER_API_KEY) {
        throw new Error(
            "OPENROUTER_API_KEY is missing in backend .env"
        );
    }

    const model =
        process.env.OPENROUTER_MODEL || "openrouter/free";

    const maxRetries = 3;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            const response = await fetch(OPENROUTER_URL, {
                method: "POST",
                headers: {
                    Authorization:
                        `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        {
                            role: "user",
                            content: prompt
                        }
                    ],
                    ...(jsonMode
                        ? {
                            response_format: {
                                type: "json_object"
                            }
                        }
                        : {})
                })
            });

            const data = await response.json();

            if (!response.ok) {
                const error = new Error(
                    data?.error?.message ||
                    `OpenRouter API failed: ${response.status}`
                );

                error.status = response.status;
                error.code = data?.error?.code;

                throw error;
            }

            return extractResponseText(data);

        } catch (error) {
            // Do not retry daily quota or rate-limit errors.
            if (isGeminiQuotaError(error)) {
                console.error(
                    "OpenRouter quota/rate limit error:",
                    error.message
                );
                throw error;
            }

            const retryable =
                isGeminiTemporaryError(error);

            if (!retryable || attempt === maxRetries) {
                console.error(
                    "OpenRouter API error:",
                    error.message
                );
                throw error;
            }

            const delay =
                1000 * Math.pow(2, attempt);

            console.log(
                `OpenRouter retrying in ${delay} ms...`
            );

            await wait(delay);
        }
    }

    throw new Error("OpenRouter request failed");
};
