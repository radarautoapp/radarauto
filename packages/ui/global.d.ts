/**
 * Shim de compat React 18 -> 19 (cópia do apps/web/global.d.ts: aqui é pra conferir o pacote sozinho, no GitHub).
 *
 * O React 19 removeu o namespace global `JSX` (agora vive em React.JSX).
 * Muitos componentes anotam retorno como `: JSX.Element`. Em vez de editar
 * dezenas de arquivos, reexpomos o namespace global apontando pro do React.
 * Remover quando todas as anotações migrarem pra React.JSX.Element / ReactElement.
 */
import type { JSX as ReactJSX } from "react";

declare global {
  namespace JSX {
    type Element = ReactJSX.Element;
    type ElementClass = ReactJSX.ElementClass;
    type ElementAttributesProperty = ReactJSX.ElementAttributesProperty;
    type ElementChildrenAttribute = ReactJSX.ElementChildrenAttribute;
    type IntrinsicElements = ReactJSX.IntrinsicElements;
    type IntrinsicAttributes = ReactJSX.IntrinsicAttributes;
    type IntrinsicClassAttributes<T> = ReactJSX.IntrinsicClassAttributes<T>;
    type LibraryManagedAttributes<C, P> = ReactJSX.LibraryManagedAttributes<C, P>;
  }
}

export {};
