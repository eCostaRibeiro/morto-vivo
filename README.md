# Morto-Vivo

**Uma central de triagem técnica para descobrir como URLs, perfis e anúncios respondem no momento da consulta.**

O Morto-Vivo é uma extensão para Google Chrome e Vivaldi que transforma uma lista de endereços em resultados organizados por evidências: disponibilidade HTTP, conteúdo renderizado, estado da plataforma, regras personalizadas e sinais de remoção ou bloqueio.

Em vez de consultar cada link manualmente, você cola uma lista ou importa um arquivo TXT e acompanha o progresso em uma tela dedicada. Cada resultado recebe um status, um motivo, uma indicação de confiança e detalhes disponíveis para revisão.

![Popup do Morto-Vivo](docs/assets/presentation/popup.png)

> Atualmente disponível para navegadores Chromium (Chrome e Vivaldi). Firefox ainda não é suportado.

## O que a ferramenta faz

- Analisa até **200 URLs por vez** coladas no popup.
- Importa até **500 URLs** de um arquivo TXT local de até 1 MB.
- Remove duplicadas e valida URLs comuns em listas de investigação, incluindo formatos defangados como `hxxp` e `[.]`.
- Consulta respostas HTTP, APIs públicas reconhecidas e o conteúdo renderizado de páginas compatíveis.
- Organiza os resultados em grupos por estado, com busca e filtros.
- Permite revisar evidências, abrir o endereço original e comparar resultados anteriores.
- Exporta resultados em CSV, JSON ou HTML.
- Salva histórico local, favoritos e classificações manuais.
- Permite criar e compartilhar regras personalizadas de classificação.

## Estados de classificação

| Estado | Significado |
|---|---|
| 🟢 **Vivo** | Evidências públicas ou compatíveis com a URL apontam para conteúdo ativo ou disponível. |
| 🟠 **Zumbi** | O endereço responde, mas apresenta bloqueio, falha temporária, erro de origem ou outro estado intermediário. |
| ⚫ **Morto** | Evidências específicas indicam inexistência, remoção, indisponibilidade ou takedown da URL observada. |
| ⚪ **Indeterminado** | A evidência é ambígua ou insuficiente, como login, CAPTCHA, anti-bot, timeout ou bloqueio de rede. |

O resultado é uma leitura técnica do momento da consulta. A categoria **Morto** descreve o recurso observado e não prova que um domínio, operador ou anúncio inteiro deixou de existir. Da mesma forma, **Indeterminado** não significa **Morto**.

Cada resultado também apresenta três dimensões separadas:

- **Status:** a síntese da classificação.
- **Confiança:** a força da evidência encontrada, sem ser uma probabilidade calibrada.
- **Tags e motivo:** contexto como `takedown`, `anti-bot`, `parked`, `dns`, `redirect-externo` ou `out-of-stock`.

## Como usar

1. Abra `chrome://extensions` no Chrome ou `vivaldi://extensions` no Vivaldi.
2. Ative **Modo do desenvolvedor**.
3. Escolha **Carregar sem compactação** e selecione a pasta que contém `manifest.json`.
4. Abra o popup da extensão.
5. Cole uma URL por linha ou use **Importar lista TXT**.
6. Clique em **Verificar Status**.
7. Revise os cartões, abra os detalhes e exporte o lote quando necessário.

Para atualizar uma instalação já carregada, substitua os arquivos da pasta permanente e clique em **Recarregar** na página de extensões.

## Tela de resultados

A tela de resultados acompanha o progresso, resume os estados encontrados e oferece filtros por categoria, busca e seleção em lote.

![Tela de resultados](docs/assets/presentation/results.png)

Ela permite:

- abrir o endereço verificado;
- revisar o motivo e as evidências;
- aplicar uma classificação manual sem apagar o resultado automático;
- selecionar vários registros e classificar todos em lote;
- reverificar URLs indeterminadas;
- exportar a seleção ou o lote completo;
- identificar URLs não consultadas após uma pausa da fila.

## Evidências e detalhes

Cada card pode mostrar os dados usados pela análise, como código HTTP, URL final, plataforma, tipo de recurso, origem da evidência e mensagens específicas da página.

![Detalhes dos resultados](docs/assets/presentation/results-details.png)

A análise pode reconhecer sinais de:

- códigos HTTP e redirecionamentos;
- NXDOMAIN e falhas de DNS;
- páginas estacionadas ou anunciadas para venda;
- bloqueios anti-bot e desafios;
- erros temporários de provedores;
- perfis públicos e cabeçalhos de conteúdo;
- anúncios pausados, indisponíveis ou esgotados;
- removals e estados de conta em plataformas reconhecidas;
- regras personalizadas definidas pelo usuário.

A confiança limitada a **Indeterminado** é preferida quando não há confirmação pública suficiente.

## Recursos de revisão

### Importação e coleta

Além de colar URLs ou enviar um TXT, o Morto-Vivo pode ler endereços exibidos na aba aberta. A coleta percorre controles de paginação reconhecidos na própria aba, revisa links, tabelas e cards e remove duplicadas antes da análise.

### Histórico

O histórico local guarda as últimas 100 análises e permite pesquisá-las, favoritá-las e refazê-las. O histórico por URL compara classificações anteriores e pode ser visualizado ou apagado separadamente.

![Histórico de análises](docs/assets/presentation/history.png)

### Classificação manual

Cada card pode receber uma classificação manual persistida no navegador. O status automático original continua disponível, junto dos motivos e de qualquer divergência entre a decisão manual e a nova análise.

### Regras personalizadas

O gerenciador de regras permite criar critérios por texto ou padrão, importar e exportar CSV e testar como uma URL será interpretada.

![Gerenciador de regras](docs/assets/presentation/rules.png)

### Escala da interface

Os controles **A−**, **A** e **A+** ajustam o tamanho do popup, resultados, histórico e regras. A preferência é salva localmente e aplicada às telas abertas.

## Plataformas reconhecidas

A extensão possui tratamento específico para diferentes tipos de endereço e inclui adaptações para:

- TikTok;
- Facebook;
- X;
- Instagram;
- Telegram;
- WhatsApp;
- Discord;
- marketplaces;
- mensagens e links de produtos;
- bibliotecas de anúncios da Meta;
- páginas genéricas.

O suporte depende da estrutura pública disponível na consulta. Login, região, privacidade, anti-bot e alterações das plataformas podem impedir uma conclusão.

## Privacidade e segurança

- Configurações e históricos ficam no armazenamento local do navegador.
- Arquivos TXT são processados localmente.
- Exportações são iniciadas pelo usuário.
- A marcação de URLs nas páginas pode ser ativada ou desativada.
- Nenhum servidor próprio recebe os resultados.
- Consultas podem enviar o endereço analisado ao site correspondente e consultas DNS aos provedores configurados pela extensão.
- O modo aba usa a sessão autenticada do navegador e só deve ser usado em perfis que você considera apropriados.
- A extensão não tenta contornar CAPTCHA, login ou anti-bot.

Leia os detalhes em [Segurança e privacidade](docs/SECURITY-AND-PRIVACY.md).

## Desenvolvimento

Requisitos locais:

- Node.js 18 ou superior;
- Chrome ou Vivaldi para testar a extensão.

A extensão não usa bundling ou build: os arquivos são carregados diretamente pelo navegador.

```powershell
npm run check
```

Esse comando valida a sintaxe e executa os testes automatizados.

Para entender a arquitetura e as convenções do projeto:

- [Guia de uso](docs/USAGE.md)
- [Guia de desenvolvimento](docs/DEVELOPMENT.md)
- [Segurança e privacidade](docs/SECURITY-AND-PRIVACY.md)
- [Apresentação técnica](docs/PRESENTATION.md)

## Instalação rápida

```text
Chrome:   chrome://extensions
Vivaldi:  vivaldi://extensions
```

Ative **Modo do desenvolvedor**, escolha **Carregar sem compactação** e selecione a pasta raiz desta extensão.
