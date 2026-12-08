/**
 * Página Créditos das fotos
 *
 * Propósito: dá o crédito (autor, título, licença e o que mudamos) das fotos de carros do
 *   Wikimedia Commons usadas no site — a licença Creative Commons de cada uma exige isso.
 * Contexto: rota /creditos, dentro do route group (content); linkada no rodapé da landing e no
 *   rodapé das páginas de conteúdo. As fotos ficam em features/flashcar/assets.
 * Regras importantes: foto nova de terceiro só entra no site com a linha dela aqui.
 */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Créditos das fotos — Flashcar",
  description: "Autores e licenças das fotos de carros usadas no site da Flashcar.",
};

const BY_SA_4 = { nome: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" };
const BY_4 = { nome: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" };
const BY_SA_2 = { nome: "CC BY-SA 2.0", url: "https://creativecommons.org/licenses/by-sa/2.0/" };

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const REDIMENSIONADA = "Redimensionada e recortada.";
const SEM_FUNDO = "Redimensionada, recortada e também usada sem o fundo.";

const FOTOS = [
  {
    carro: "Volkswagen Polo",
    titulo: "Volkswagen POLO TSI Highline (ABA-AWCHZ) front.jpg",
    autor: "Tokumeigakarinoaoshima",
    licenca: BY_SA_4,
    mudancas: REDIMENSIONADA,
  },
  {
    carro: "Hyundai HB20",
    titulo: "Hyundai HB20 Platinum 2025.jpg",
    autor: "Just a Man",
    licenca: BY_4,
    mudancas: SEM_FUNDO,
  },
  {
    carro: "Chevrolet Onix",
    titulo: "Chevrolet Onix Mk2 RS 2020 in Maldonado - front.jpg",
    autor: "NaBUru38",
    licenca: BY_SA_4,
    mudancas: REDIMENSIONADA,
  },
  {
    carro: "Volkswagen T-Cross",
    titulo: "Volkswagen T-Cross 170 TSi Trendline 2022.jpg",
    autor: "RL GNZLZ",
    licenca: BY_SA_2,
    mudancas: REDIMENSIONADA,
  },
  {
    carro: "Toyota Corolla",
    titulo: "2023 Toyota Corolla 2.0 XEi (Brazil).jpg",
    autor: "Just a Man",
    licenca: BY_4,
    mudancas: SEM_FUNDO,
  },
  {
    carro: "Nissan Kicks",
    titulo: "2018 Nissan Kicks SV front 3.30.19.jpg",
    autor: "Kevauto",
    licenca: BY_SA_4,
    mudancas: SEM_FUNDO,
  },
  {
    carro: "Toyota Hilux",
    titulo: "2024 Toyota HiLux GR Sport front.jpg",
    autor: "LuvsMG481",
    licenca: BY_SA_4,
    mudancas: "Usada sem o fundo e com a placa alterada.",
  },
];

export default function CreditosPage() {
  return (
    <>
      <span className="content-eyebrow">Créditos</span>
      <h1>Créditos das fotos</h1>
      <p className="content-updated">Fotos de carros do Wikimedia Commons</p>

      <p>
        As fotos de carros do site vêm do Wikimedia Commons e são usadas conforme a licença Creative
        Commons que cada autor escolheu. As versões que alteramos das fotos com licença CC BY-SA
        seguem a mesma licença da original.
      </p>

      <ul>
        {FOTOS.map((foto) => (
          <li key={foto.titulo}>
            <strong>{foto.carro}:</strong>{" "}
            <a
              href={`${COMMONS}${foto.titulo.replaceAll(" ", "_")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              “{foto.titulo}”
            </a>
            , de {foto.autor}, licença{" "}
            <a href={foto.licenca.url} target="_blank" rel="noopener noreferrer">
              {foto.licenca.nome}
            </a>
            . {foto.mudancas}
          </li>
        ))}
      </ul>
    </>
  );
}
