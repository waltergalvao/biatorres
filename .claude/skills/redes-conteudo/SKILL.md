---
name: redes-conteudo
description: Escrita de conteúdo para o Instagram e o TikTok da Beatriz Torres Arquitetura. Use sempre que for escrever ou revisar uma legenda, um roteiro de Reels ou TikTok, os textos de um carrossel, uma sequência de stories (com caixinha, enquete ou teste), uma resposta a comentário ou o texto de um post de projeto. Define a voz da Beatriz nas redes, a estrutura de storytelling (gatilho, decisão, resultado, convite), a primeira frase, os modelos por formato, a adaptação para o TikTok e o checklist antes de entregar.
---

# Escrever para as redes da Beatriz

Baseado no curso de redes sociais de Juliana Campelo (Aulas 3 e 4 e o PDF "Banco de ideias"), adaptado à Beatriz Torres. A estratégia (público, gatilhos, linha editorial) está em `redes-estrategia`. A pauta, em `redes-calendario`. Para conteúdo que não nasce de um projeto (dicas, curiosidades, plantas comentadas), use também `redes-autoridade`.

## A ideia central: contar como história

Para o curso, o que funciona desde sempre é o **storytelling**. O cérebro é preguiçoso, ainda mais rolando o feed para relaxar: uma história tem ordem, contexto e curiosidade, e a pessoa acompanha sem esforço. Conteúdo técnico seco ("qual pedra branca usar na cozinha") cansou. O mesmo conteúdo dentro de uma história continua funcionando:

> Seco: "As melhores pedras claras para cozinha são..."
>
> Com história: "Ela cozinha todo dia e a casa vive cheia, mas queria muito uma bancada clara. Escolhemos X por causa disso e disso..."

A história também aumenta o valor percebido. Quem assiste pensa "olha o nível de detalhe" e "ela trouxe o pedido do cliente para dentro do projeto". Deixar bonito é a parte fácil. O que vale é resolver a dor e trazer o desejo do cliente, e é isso que a história mostra.

Nem tudo precisa de história: posts **contemplativos** (só as imagens) são importantes e podem ter legenda curta.

## A estrutura de quase todo post

1. **Gancho:** a primeira frase da legenda, a primeira tela do carrossel ou os 2 primeiros segundos do vídeo. Começa dentro da situação, com a dor, o desejo ou o medo.
2. **Contexto:** quem e o quê. É o cliente real (com autorização) ou a **situação típica** ("quem compra o sofá antes de medir a porta..."). Nunca um cliente inventado apresentado como real.
3. **Decisão:** o que foi feito ou o que fazer, e **por quê**. O porquê é o que mostra a autoridade.
4. **Resultado:** o desejo atendido, ou o erro evitado.
5. **Convite:** um só, sóbrio e ligado ao assunto. Exemplos: "Me mande a planta do seu studio pelo WhatsApp, o link está na bio", "Salve para levar na loja", "Qual destes é o seu caso? Me conta nos comentários".

**Quem fala:** a Beatriz, em primeira pessoa ("eu"), falando com "você".

## A voz nas redes

Siga a voz da skill `artigos-blog`: as seções "Como falamos", "Tradução do vocabulário de arquitetura" e "O texto não pode parecer escrito por IA" valem também aqui. Isso inclui não usar travessão nem emoji, não usar as palavras de revista de decoração e não usar as estruturas manjadas de IA. Nas redes, ajuste assim:

- **Mais curto.** Legenda de feed com 3 a 8 parágrafos curtos (de 1 a 3 linhas no celular). Contemplativo com 1 a 3. A primeira linha é a única que aparece antes do "mais": ela precisa fazer a pessoa abrir.
- **Direto ao ponto, sem cumprimento.** No vídeo e nos stories, nada de "Oi, gente, tudo bem? Hoje eu vou falar...". Para o curso, as pessoas estão com pressa. Comece pelo assunto.
- **Linguagem leiga.** Termo técnico só com a tradução na mesma frase (layout é "o desenho de onde fica cada móvel", caderno técnico é "o manual da obra").
- **Nomes dos serviços** sempre como no site: "consultoria de interiores", "projeto por ambiente", "apartamento completo".
- Verdade acima de perfeição: o público rejeita rotina perfeita e mentira. Mostrar o que deu trabalho humaniza.

## Regras do conteúdo

- **Sem preço** em legenda, imagem ou vídeo: o preço fica no site (`src/data/social.ts`).
- **Nada inventado:** depoimento, cliente, número de projetos, estatística, medida ou norma. Medida e regra técnica só se forem conhecidas e confirmadas pela Beatriz. Na dúvida, escreva `[CONFIRMAR COM A BEATRIZ]` no rascunho. Fato sobre os serviços só se estiver em `src/data/services.ts` ou `src/data/support.ts`.
- **Projeto conceitual** ou estudo é apresentado como tal ("estudo para um studio de 30 m²"), nunca como obra de cliente.
- **Sem promessa** ("seu apê vai parecer o dobro") e sem autoelogio comparativo.
- **Sem venda agressiva.** O convite é um só e sóbrio.
- **Nada de "leia a legenda":** o vídeo se explica sozinho.
- **Hashtags:** exatamente 5 no Instagram (o limite atual é 5 por post). Combine nicho e busca: `#apartamentopequeno`, `#arquiteturadeinteriores`, `#projetodeinteriores`, `#primeiroape`, `#projetoonline`, `#studio`, `#decoracaoapartamentopequeno`. O curso recomenda "arquiteta + cidade". Como a Beatriz atende online, troque por algo como `#arquitetaonline`, e use a cidade só se ela quiser atrair clientes de lá.
- **Primeiro comentário fixado:** se for o padrão do perfil, o mesmo de sempre com o WhatsApp. Veja o arquivo de legendas do repositório, se existir (`social-export/legendas.md`).

## Formatos: o que entregar

Os modelos detalhados, com exemplos, estão em [references/modelos.md](references/modelos.md). Em resumo:

- **Legenda de feed:** gancho, contexto, decisão e porquê, resultado, convite e as 5 hashtags.
- **Roteiro de Reels e TikTok:** uma tabela com o tempo, o que aparece na tela, o texto na tela e a narração, mais a sugestão de vibe da música, a capa e a legenda. Gancho visual e falado nos 2 primeiros segundos. Alvo de 20 a 60 segundos (sugestão nossa). O Reels hoje aceita vídeos mais longos (confira o limite no app). O curso, que é de antes da mudança, fala em 90 segundos.
- **Carrossel:** de 5 a 10 telas. Capa com título em duas linhas (a segunda em itálico, no padrão das artes do site), uma ideia por tela e a última tela com o convite. Se o repositório tiver o gerador de artes do feed (`src/data/feed.ts`), escreva no formato dos tipos de tela que ele aceita.
- **Stories:** de 4 a 8 telas, alternando vídeo, foto e texto, com **uma** interação (caixinha com tema definido, enquete ou teste) e ligação com o post do feed.
- **Resposta a comentário:** curta, pessoal, respondendo de verdade, e puxando para o direct quando for pedido de orçamento. Sempre para aprovação antes de enviar.

## Caixinha de perguntas, enquete e teste

- **A caixinha precisa de tema definido.** "Pergunte qualquer coisa" trava a pessoa. "Dúvidas sobre mobiliar o primeiro apê" ou "Seu studio tem um canto que não funciona? Me conta" gera perguntas.
- Se a caixinha vier vazia, o curso manda a própria Beatriz enviar as perguntas que o cliente ideal faria. Ela é anônima.
- **As perguntas recebidas são pauta.** Anote em `redes-estrategia/references/gatilhos.md`.
- **Enquete** para engajar ("sofá retrátil ou de dois lugares?"). **Teste** para indicar o serviço ("mais A, mais B ou mais C?").

## Adaptação para o TikTok

Não vem do curso. É a nossa forma de reaproveitar.

- O mesmo vídeo do Reels, **sem a marca d'água** de outra rede.
- A **palavra-chave** do assunto é dita nos primeiros segundos e aparece no texto da tela, porque a busca do TikTok lê os dois: "studio de 30 m²", "primeiro apartamento", "cozinha pequena".
- Legenda curta com a palavra-chave e de 3 a 5 hashtags.
- O tom pode ser um pouco mais espontâneo. Vídeo filmado no celular funciona bem.
- A chamada para ação aponta para o perfil ("o WhatsApp está no perfil") ou para comentar.

## Checklist antes de entregar

1. O post resolve uma dor, um desejo ou um medo da lista de gatilhos, ou é contemplativo de propósito?
2. A primeira frase, a primeira tela ou os primeiros 2 segundos fazem o cliente ideal parar?
3. Tem o **porquê** da decisão, e não só o quê?
4. Algum fato, medida, cliente ou número precisa de confirmação? Se sim, está marcado?
5. Sem preço, sem travessão, sem emoji, sem palavra de revista, sem cumprimento.
6. Um convite só, sóbrio. Exatamente 5 hashtags no Instagram.
7. Os stories do dia estão ligados ao post?
8. Entregue como rascunho para aprovação. Publicar ou agendar é com `redes-calendario`, depois do ok.
