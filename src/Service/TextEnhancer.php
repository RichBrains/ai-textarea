<?php

namespace RichBrains\AITextarea\Service;

use Symfony\Contracts\HttpClient\HttpClientInterface;

class TextEnhancer
{
    public function __construct(
        private readonly HttpClientInterface $httpClient,
        private readonly ?string $apiKey,
        private readonly string $model,
        private readonly ?string $baseUrl,
        private readonly string $systemPrompt,
    ) {}

    public function enhance(string $text, string $instruction): string
    {
        if (!$this->apiKey) {
            throw new \RuntimeException(
                "AI API key not configured. Set ai_textarea.api_key or AI_TEXTAREA_API_KEY env var.",
            );
        }

        $endpointBase = rtrim($this->baseUrl ?: "https://api.openai.com", "/");
        $url = $endpointBase . "/v1/chat/completions";

        $messages = [
            ["role" => "system", "content" => $this->systemPrompt],
            [
                "role" => "user",
                "content" => sprintf(
                    "Instruction:\n%s\n\nOriginal text:\n<<<\n%s\n>>>\n\nReturn only the improved text, no extra commentary.",
                    $instruction,
                    $text,
                ),
            ],
        ];

        $payload = [
            "model" => $this->model,
            "messages" => $messages,
            "temperature" => 0.7,
        ];

        $response = $this->httpClient->request("POST", $url, [
            "headers" => [
                "Authorization" => "Bearer " . $this->apiKey,
                "Content-Type" => "application/json",
            ],
            "json" => $payload,
            "timeout" => 30,
        ]);

        $data = $response->toArray(false);

        if (!isset($data["choices"][0]["message"]["content"])) {
            $message =
                $data["error"]["message"] ??
                "No content returned from AI provider";
            throw new \RuntimeException($message);
        }

        return trim($data["choices"][0]["message"]["content"]);
    }
}
