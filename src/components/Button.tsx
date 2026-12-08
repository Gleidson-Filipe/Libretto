import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
  /**
   * Tamanhos do pen:
   * sm "Continuar no título" (6/10, r 9) · chip "Gerar mais" (6/11, r 10) · apply "Ver antes e depois" (7/12, r 10)
   * head "Puxar parecidos" (8/12, r 11) · md barra (h 38, r 11) · create "Criar projeto" (h 44, r 14) · lg consulta (h 46, r 14)
   */
  size?: "sm" | "chip" | "apply" | "head" | "md" | "create" | "lg";
  icon?: ReactNode;
  iconEnd?: ReactNode;
};

/** Botão com sulco (pen: "Sulco / X" > face). O sulco acende em verde no hover. */
export function Button({ variant = "secondary", size = "sm", icon, iconEnd, children, className, ...rest }: Props) {
  return (
    <span className={`groove ${size}`}>
      <button type="button" className={["btn", variant, size, className].filter(Boolean).join(" ")} {...rest}>
        {icon}
        {children}
        {iconEnd}
      </button>
    </span>
  );
}
