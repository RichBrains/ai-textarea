<?php

namespace RichBrains\AITextarea\DependencyInjection;

use Symfony\Component\Config\Definition\Builder\TreeBuilder;
use Symfony\Component\Config\Definition\ConfigurationInterface;

class Configuration implements ConfigurationInterface
{
    public function getConfigTreeBuilder(): TreeBuilder
    {
        $treeBuilder = new TreeBuilder("ai_textarea");

        $treeBuilder
            ->getRootNode()
            ->children()
            ->scalarNode("api_key")
            ->defaultNull()
            ->info("AI provider API key (OpenAI-compatible)")
            ->end()
            ->scalarNode("model")
            ->defaultValue("gpt-4o-mini")
            ->end()
            ->scalarNode("base_url")
            ->defaultNull()
            ->info("Override base URL (e.g., https://api.openai.com)")
            ->end()
            ->scalarNode("system_prompt")
            ->defaultValue(
                "You are a helpful writing assistant. Improve text according to the user instruction. Return only the improved text.",
            )
            ->end()
            ->end();

        return $treeBuilder;
    }
}
