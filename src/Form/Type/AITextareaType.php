<?php

namespace RichBrains\AITextarea\Form\Type;

use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\Form\FormView;
use Symfony\Component\OptionsResolver\OptionsResolver;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

class AITextareaType extends AbstractType
{
    public function __construct(
        private readonly UrlGeneratorInterface $router,
        private readonly CsrfTokenManagerInterface $csrfTokenManager,
    ) {}

    public function getParent(): ?string
    {
        return TextareaType::class;
    }

    public function getBlockPrefix(): string
    {
        return "ai_textarea";
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            "ai_actions" => [
                "friendly",
                "professional",
                "fix_grammar",
                "shorter",
                "longer",
            ],
        ]);
        $resolver->setAllowedTypes("ai_actions", "array");
    }

    public function buildView(
        FormView $view,
        FormInterface $form,
        array $options,
    ): void {
        $view->vars["ai_actions"] = array_values(
            array_unique(array_map("strval", $options["ai_actions"])),
        );
        $view->vars["ai_endpoint"] = $this->router->generate(
            "ai_textarea_enhance",
        );
        $view->vars["ai_csrf"] = $this->csrfTokenManager
            ->getToken("ai_textarea")
            ->getValue();
    }
}
