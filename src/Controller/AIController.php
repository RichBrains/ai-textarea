<?php

namespace RichBrains\AITextarea\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Csrf\CsrfToken;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;
use RichBrains\AITextarea\Service\TextEnhancer;

class AIController extends AbstractController
{
    public function __construct(
        private readonly TextEnhancer $enhancer,
        private readonly CsrfTokenManagerInterface $csrfTokenManager,
    ) {}

    #[
        Route(
            path: "/_ai_textarea/enhance",
            name: "ai_textarea_enhance",
            methods: ["POST"],
        ),
    ]
    public function enhance(Request $request): JsonResponse
    {
        $token = $request->headers->get("X-CSRF-TOKEN", "");
        $valid = $this->csrfTokenManager->isTokenValid(
            new CsrfToken("ai_textarea", $token),
        );
        if (!$valid) {
            return new JsonResponse(["error" => "Invalid CSRF token"], 403);
        }

        $payload = json_decode($request->getContent(), true);
        $text = $payload["text"] ?? "";
        $prompt = $payload["prompt"] ?? "";
        $action = $payload["action"] ?? null;

        if (!is_string($text) || trim($text) === "") {
            return new JsonResponse(["error" => "Missing text"], 400);
        }

        $instruction = $prompt ?: "";
        if (!$instruction && $action) {
            $map = [
                "friendly" => "Make the text more friendly and approachable.",
                "professional" =>
                    "Make the text more professional and concise.",
                "fix_grammar" => "Fix grammar, spelling, and clarity.",
                "shorter" => "Shorten the text while preserving meaning.",
                "longer" => "Expand the text with more detail and clarity.",
            ];
            $instruction = $map[$action] ?? "";
        }
        if (!$instruction) {
            $instruction = "Improve clarity and fix any errors.";
        }

        try {
            $result = $this->enhancer->enhance($text, $instruction);
            return new JsonResponse(["text" => $result]);
        } catch (\Throwable $e) {
            return new JsonResponse(
                [
                    "error" => "AI request failed",
                    "details" => $e->getMessage(),
                ],
                500,
            );
        }
    }
}
