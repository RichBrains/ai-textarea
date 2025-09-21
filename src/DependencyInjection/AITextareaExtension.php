<?php

namespace RichBrains\AITextarea\DependencyInjection;

use Symfony\Component\Config\FileLocator;
use Symfony\Component\DependencyInjection\ContainerBuilder;
use Symfony\Component\DependencyInjection\Extension\PrependExtensionInterface;
use Symfony\Component\DependencyInjection\Loader\YamlFileLoader;
use Symfony\Component\HttpKernel\DependencyInjection\Extension;

class AITextareaExtension extends Extension implements PrependExtensionInterface
{
    public function load(array $configs, ContainerBuilder $container): void
    {
        $configuration = new Configuration();
        $config = $this->processConfiguration($configuration, $configs);

        $container->setParameter("ai_textarea.api_key", $config["api_key"]);
        $container->setParameter("ai_textarea.model", $config["model"]);
        $container->setParameter("ai_textarea.base_url", $config["base_url"]);
        $container->setParameter(
            "ai_textarea.system_prompt",
            $config["system_prompt"],
        );

        $loader = new YamlFileLoader(
            $container,
            new FileLocator(__DIR__ . "/../Resources/config"),
        );
        $loader->load("services.yaml");
    }

    public function prepend(ContainerBuilder $container): void
    {
        // Auto-register the form theme for our type only
        $container->prependExtensionConfig("twig", [
            "form_themes" => ["@AITextarea/form/ai_textarea.html.twig"],
        ]);
    }
}
