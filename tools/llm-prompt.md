# Tarefa: gerar perguntas de quiz (cadeira {{CADEIRA}})

Vais criar perguntas de escolha múltipla em pt-PT a partir da matéria anexa, num formato JSON exato, e devolver tudo num único ficheiro `.zip`.

## Material (neste zip)

- `docs/<documento>.md`: texto de cada slide/PDF. Cada página é uma secção `## p. N`. `_[figura]_` marca páginas com figura real.
- `figuras/<documento>/p-<N>.jpg`: imagem de **todas** as páginas (baixa resolução; `<N>` é o número da página, com zeros à esquerda). Vê-as: os diagramas, modelos e tabelas dos slides só aparecem aqui, não no `.md`.

- `imagens/<ficheiro>`: imagens soltas (diagramas, esquemas) que também são matéria.

Documentos (e páginas em que o `.md` detetou imagens raster; há mais figuras desenhadas que só se veem nos JPG):

{{DOCS}}

Imagens soltas:

{{IMAGENS}}

## O que entregas

Um zip `perguntas-{{CADEIRA}}.zip` com **só** ficheiros JSON, um por tema:

```
content/{{CADEIRA}}/<tema-slug>.json
```

Usa execução de código/ferramenta de ficheiros para criar o zip. Se não tiveres, devolve cada ficheiro num bloco de código com o caminho como título.

## Temas

Segue a estrutura da própria matéria: um tema por documento, ou por secção quando o documento é longo (mais de ~40 páginas). Não inventes agrupamentos. Cobre toda a matéria do tema, sem repetir perguntas. Aponta a 15 a 30 perguntas por documento, mais se a matéria for densa.

## Formato de cada ficheiro

```json
{
  "cadeira": "{{CADEIRA}}",
  "tema": "Nome legível do tema",
  "documento": "<nome do documento, igual ao nome do ficheiro .md sem extensão>",
  "perguntas": [
    {
      "q": "Texto da pergunta?",
      "opcoes": ["A", "B", "C", "D"],
      "certa": 1,
      "explicacao": "Porque a B está certa e a tentadora C está errada. 1-3 frases, só com o que a matéria diz.",
      "fonte": "<documento>, p. 12"
    }
  ]
}
```

Regras:

- 4 opções, normalmente com exatamente uma certa; `certa` é o índice (começa em 0). Distratores plausíveis mas claramente errados segundo a matéria. Varia a posição da certa.
- Minoria de outros formatos:
  - Verdadeiro/falso: `"opcoes": ["Verdadeiro", "Falso"]`, `q` começa por "Verdadeiro ou falso:".
  - Várias certas: `"certa": [0, 2]` (2+ índices distintos), `q` termina com "(escolhe todas as certas)".
- `fonte` = documento + página exata onde a matéria responde (`"<documento>, p. N"`). A página tem de ser exata: o site abre esse slide.
- Não inventes factos que a matéria não afirma. Salta o que for ambíguo. Sem perguntas duplicadas no tema.
- pt-PT. JSON válido (aspas duplas, sem vírgulas finais, sem comentários).

## Imagens (opcional, só quando a pergunta é sobre a figura)

Usa só quando a pergunta depende de um diagrama, modelo, tabela ou arquitetura que viste em `figuras/` (qualquer página, não só as listadas). Acrescenta à pergunta:

```json
"imagem": "{{CADEIRA}}/<documento>.pdf#<página>",
"imagemAlt": "O que a figura mostra, sem revelar a resposta"
```

- O site renderiza essa página do PDF; tu **não** crias imagens nem as incluis no zip.
- Para uma imagem solta de `imagens/`, usa o caminho indicado na lista acima. Uma imagem solta não tem página: a `fonte` é o documento relacionado com `p. N`, ou `"<ficheiro>, p. 1"` se não houver.
- Escolhe uma página cujo texto não contenha a resposta.
- Não metas a página só por decoração. Numa pergunta normal, nada de `imagem`.

## Antes de entregar, confirma

1. Todos os ficheiros são JSON válido.
2. `cadeira` é `{{CADEIRA}}` e `documento` é exatamente um dos nomes listados acima.
3. Todas as `fonte` e `imagem` apontam para páginas que existem.
4. `certa` está dentro do intervalo das opções.
