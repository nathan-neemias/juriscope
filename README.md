# Juriscope

Prazos processuais sem planilha. O Juriscope lê as intimações do Diário de Justiça Eletrônico, marca o ato, a parte e o prazo, conta os dias úteis com fins de semana e feriados e coloca o vencimento na agenda do advogado responsável.

Projeto autoral de [Nathan Neemias](https://github.com/nathan-neemias) para mostrar como penso produto. **Todos os dados são fictícios.**

Veja rodando, como vídeo e em tela cheia, em [nathanneemias.netlify.app](https://nathanneemias.netlify.app/#sistemas).

![Juriscope lendo uma intimação do TRF4](docs/tela.png)

## O que funciona

- **Contagem de prazo de verdade** (`src/juriscope/data.ts`, função `prazo`): a publicação no DJE é considerada feita no primeiro dia útil depois da disponibilização, e o prazo começa a contar no primeiro dia útil depois da publicação (Lei 11.419/2006, art. 4º; CPC, arts. 219 e 224). Fins de semana e feriados são pulados.
- **Sincronizar DJE** traz uma intimação nova. Ao abrir, a IA "lê" o texto, destaca ato, prazo, parte e advogado e mostra a linha do tempo: disponibilização, publicação, início da contagem e vencimento.
- **Criar prazo** leva o vencimento para a agenda de quem você escolher.
- **Agenda** mensal com feriados, cor por urgência (vermelho vence até amanhã, âmbar nos próximos 5 dias úteis) e lista do dia.
- **Processos** com valor da causa, risco de perda, próximo prazo e ordenação por risco.
- **Modo tour**: um roteiro com cursor e legendas que roda sozinho (`?tour` na URL).

## Rodar

```bash
npm install
npm run dev
```

## Stack

React 19, TypeScript e CSS puro, num canvas de 1280 × 780 que escala para caber na tela. Sem bibliotecas de UI.
