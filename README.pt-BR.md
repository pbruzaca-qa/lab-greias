# Lab Gréias — Orquestrador Multiagente de Simulação de QA

🌐 **Idioma:** [English](./README.md) | Português (Brasil)

[![CI](https://github.com/pbruzaca-qa/lab-greias/actions/workflows/ci.yml/badge.svg)](https://github.com/pbruzaca-qa/lab-greias/actions/workflows/ci.yml)

> Laboratório educacional de QA. Todas as personas, fluxos de pagamento, payloads e simulações de defeitos são 100% fictícios.

Orquestrador CLI em Node.js (`v1.3.0`) que simula um ciclo completo de entrega de software fintech com três agentes de IA (**Pênfredo**, **Dino** e **Ênio**), um **Test Oracle** determinístico em JavaScript, injeção de falhas Shift-Left, registro de telemetria no Google Sheets (`A:O`), geração incremental de evidências em Markdown, testes unitários nativos (`node:test`), CI no GitHub Actions e dashboard interativo de observabilidade no **Looker Studio**.

**Dashboard de Telemetria ao Vivo:** [Lab Gréias — Multi-Agent QA & Test Oracle (Looker Studio)](https://datastudio.google.com/s/tE15i_iLrFY)

[![Lab Gréias — Dashboard Multi-Agent QA & Test Oracle](docs/assets/looker-studio-dashboard.png)](https://datastudio.google.com/s/tE15i_iLrFY)

*Clique na prévia do dashboard acima para abrir o relatório interativo no Looker Studio (com filtros, cross-filtering e links clicáveis para as evidências no GitHub).*

---

## Contexto e Narrativa de Portfólio (Lab Gréias → GRÉIAS Fintech)

O **Lab Gréias** (inicialmente prototipado em Android/Termux como *Kinetic Orchestrator* antes de migrar para Windows/Node.js) atua como a **Fase 1** de um ambiente estruturado de prática em Engenharia de Qualidade:

1. **Fase 1 — `lab-greias` (Este Repositório):** Foca em modelagem de processo SDLC, validação de requisitos e massa de dados, injeção de defeitos Shift-Left, asserções automatizadas de contrato JSON/HTTP (Test Oracle), visualização de telemetria e triagem rigorosa de QA separando falhas controladas de defeitos reais (`BUG-PAY-001` e quebras de contrato de PO/SM).
2. **Fase 2 — [`greias-fintech-qa`](https://github.com/pbruzaca-qa/greias-fintech-qa) ([App ao Vivo](https://greias-fintech-qa.vercel.app)):** Em vez de manter apenas um mock local simples em Express, o SUT fintech simulado evoluiu para um banco digital full-stack real (Next.js, 13 endpoints REST, ledger em centavos inteiros, Chaos Monkey e pipelines de CI com Newman, Playwright e k6).

Ambos os repositórios compartilham o mesmo universo mitológico (as três Greias — **Pênfredo**, **Dino** e **Ênio** — e **Perseu**), mantendo **100% de independência** em código e execução.

---

## Telemetria Verificada da Campanha (`GREIAS-LAB-S01`, Executada na `v1.1.0`, `2026-11-27` a `2026-12-05`)

> **Nota de Transparência entre Versões:** O conjunto oficial de telemetria abaixo refere-se à campanha **`GREIAS-LAB-S01`**, executada na `v1.1.0`. O motor do orquestrador já se encontra na **`v1.3.0`** (modularização interna, configuração de aba por ambiente, CI/CD e documentação bilíngue), mantendo **100% de compatibilidade** com o esquema `A:O` e o dashboard no Looker Studio.

Ao longo da campanha padronizada `GREIAS-LAB-S01` (aba `Lab-Greias`, `100` execuções verificadas: `55` determinísticas cobrindo `PAY-001`–`PAY-011` e `45` exploratórias Shift-Left), o **Test Oracle** e o **Looker Studio** registraram:

| Métrica | Valor | Observações |
| --- | --- | --- |
| **Total de Execuções Verificadas** | `100` | `55` determinísticas (`5` runs × `11` cenários) + `45` exploratórias |
| **Taxa de Aprovação do Oracle** | `59%` | `59 PASS` (`43` determinísticas + `16` exploratórias) |
| **Divergências do Oracle (`MISMATCH`)** | `41` | `12` determinísticas + `29` exploratórias |
| **Falhas Injetadas (`Bug Triggered? = Yes`)** | `23` | `PAY-003`/`PAY-004` controlados + injeções exploratórias |
| **Defeitos Críticos** | `10` | Falhas de concorrência sem lock / multicamadas (`race_condition`) |

### Principais Achados de QA da Campanha
- **HTTP `200` ≠ Comportamento Válido:** Quase metade de todas as respostas `HTTP 200` da campanha foi marcada como `MISMATCH` pelo Test Oracle independente (ex.: `PAY-004` retornando `200` sem lock de concorrência/idempotência, ou omissões de contrato em PO/SM que ainda resultaram em `200` no Dev simulado).
- **Falha Controlada vs. Defeito Real:** `PAY-003` (`webhook_timeout`) retornou `HTTP 504` e obteve `5/5 PASS` porque a falha foi tratada graciosamente conforme o contrato; já `PAY-004` (`race_condition`) falhou `5/5 MISMATCH` (falso sucesso `HTTP 200`, `severity: critical`).
- **Distribuição por Tipo de Defeito (nas `46` execuções classificadas: `41` `MISMATCH` + `5` timeouts tratados em `PAY-003`):** `po_requirement_defect` (`41,3%`), `webhook_timeout` (`21,7%`), `multi_layer_defect` (`17,4%`), `race_condition` (`10,9%`) e `sm_testdata_defect` (`8,7%`).

### Estrutura de Evidências e Auditoria (`100` Execuções vs. `32` Arquivos Markdown)
Para clareza de auditoria, observe a diferença entre **execuções individuais** e **arquivos de evidência** em [`docs/evidence/`](./docs/evidence):
- **Agrupamento por Lote CLI:** `saveEvidenceReport` grava **um arquivo Markdown por invocação da CLI** (`run-<timestamp>_<target>.md`). Execuções em lote como `all`, `PAY-006..PAY-011`, `exploratory_x16` e `exploratory_x17` agrupam múltiplos `run_id` dentro de um mesmo `.md`.
- **Sheets vs. Arquivos de Evidência:** As `100` execuções verificadas no Google Sheets e Looker Studio apontam para `23` arquivos `.md` individuais/em lote referentes à campanha de `2026-11-27`–`2026-12-05` (incluindo `run-2026-11-30T22-57-49_exploratory_x9.md`, reconstruído com transparência a partir da telemetria no Sheets após interrupção de lote antes de `saveEvidenceReport`). No total de [`docs/evidence/`](./docs/evidence) (`32` arquivos `.md` + `.gitkeep`), o repositório também preserva execuções pré-`v1.1` / complementares e registros de `ERROR` de runtime/cota que `runAgents` evita gravar no Sheets.

---

## Arquitetura Multiagente e Test Oracle (`v1.3.0`)

Cada execução (`index.js` + módulos em `src/`, `v1.3.0`) coordena três turnos sequenciais usando modelos **Gemini 3** dedicados via SDK oficial `@google/genai`:

| Agente | Papel | Prompt de Sistema | Modelo Padrão | Margem de Falha Exploratória |
| --- | --- | --- | --- | --- |
| **Pênfredo** | Product Owner (PO) | `prompts/penfredo_po.txt` | `gemini-3.1-flash-lite` | `15%` (omite regras de negócio ou critérios obrigatórios) |
| **Dino** | Scrum Master & Massa de Dados (SM) | `prompts/dino_sm.txt` | `gemini-3.5-flash-lite` | `15%` (endpoint incorreto ou payload de sucesso inválido) |
| **Ênio** | Desenvolvedor Backend Simulado | `prompts/enio_dev.txt` | `gemini-3.6-flash` | `15%` (injeção de `race_condition` ou `webhook_timeout`) |

### Principais Capacidades
- **Modo Suíte Determinística (`PAY-001` a `PAY-011`):** Desativa injeção intencional em Pênfredo e Dino (`FAULT_INJECTION: DISABLED`) e orienta Ênio a simular cenários exatos de pagamento Pix (`200`, `400`, `404`, `409`, `422`, `500`, `504`), contando com os Test Oracles independentes para capturar desvios espontâneos do LLM (como os `po_requirement_defect` determinísticos).
- **Modo Exploratório Shift-Left (`node index.js` / `exploratory:N`):** Sorteia independentemente `EXPLORATORY_FAULT_RATE = 0.15` entre Pênfredo, Dino e Ênio para detectar defeitos de requisito, massa de dados e código.
- **Test Oracles Determinísticos em JS (`evaluatePoOracle`, `evaluateSmOracle`, `evaluateDevOracle`):** Executam asserções locais determinísticas (zero tokens extras de LLM) validando sintaxe JSON, chaves obrigatórias, tipos de campo, `ALLOWED_HTTP_STATUSES`, `ALLOWED_BUG_TYPES`, consistência entre `bug_triggered`/`bug_type`, `response_mock.message`, correspondência com `condition.sabotage` e exigência estrita de `HTTP 200` quando `bug_triggered === false` no modo exploratório.
- **Lotes CLI, Cadência e Trava de Segurança (`parseExploratoryTarget`, `resolveConditions`, `parseCliArgs`):** Aceita execuções únicas, lotes exploratórios (`exploratory:N`), faixas (`PAY-006..PAY-011`), listas (`PAY-004,PAY-009`) e `all`, com intervalo configurável (`60s` padrão; `65s` operacional) e trava `MAX_BATCH_RUNS` (padrão `19`, mantendo margem de segurança abaixo do teto de `20 RPD` do Free Tier, liberável via `--force`).
- **Persistência Incremental e Isolamento no Google Sheets (`A:O`):** Gera timestamps em `America/Sao_Paulo`, `run_id` determinístico (`RUN-YYYYMMDD-HHmmss-XX`), classificação de métricas (`status`, `oracle_result`, `defect_type`, `severity`) e `evidence_link` pré-calculado. `saveEvidenceReport` atualiza o `.md` a cada iteração do loop para evitar links órfãos em quedas, `runAgents` não grava erros de cota/runtime no Sheets, e `GOOGLE_SHEETS_TAB_NAME` permite isolar testes locais da aba principal `Lab-Greias`.

### O que evoluiu na `v1.3.0`
- **Modularização em `src/`:** Separação do monolito `index.js` em módulos coesos (`src/config.js`, `src/oracles.js`, `src/reporters.js`, `src/sheets.js`, `src/agents.js`, `src/cli.js`), preservando 100% da interface pública em `index.js`.
- **Configuração da Aba via `.env` (`GOOGLE_SHEETS_TAB_NAME`):** Leitura dinâmica de `GOOGLE_SHEETS_TAB_NAME` com fallback seguro para `'Lab-Greias'` (`src/sheets.js`), permitindo validar refatorações em abas de homologação (ex.: `Testes-v1.3`) sem poluir o Looker Studio.
- **CI no GitHub Actions (`.github/workflows/ci.yml`):** Execução automática de `npm run check` (cobrindo `index.js`, `src/*.js` e `tests/oracle.test.js`) e `npm test` offline a cada `push` e `pull_request`.
- **Documentação Bilíngue (`README.pt-BR.md`):** Adição do README completo em Português (Brasil) com navegação cruzada no topo.

---

## Pré-requisitos

- **Node.js** (testado em `v24.21.0` LTS)
- **Chave de API do Google AI Studio** (`GEMINI_API_KEY`)
- **Service Account do Google Cloud** (`credentials.json` na raiz do projeto) + ID da planilha (`GOOGLE_SHEETS_SPREADSHEET_ID`) para persistência no Google Sheets *(opcional: se omitidos, a execução local, os testes unitários e os relatórios em `docs/evidence/` continuam funcionando)*

---

## Início Rápido

1. **Clone o repositório e instale as dependências:**
   ```bash
   git clone https://github.com/pbruzaca-qa/lab-greias.git
   cd lab-greias
   npm install
   ```
   *(No Windows PowerShell, utilize `npm.cmd install`.)*

2. **Configure as variáveis de ambiente (`.env`):**
   ```env
   GEMINI_API_KEY=sua_chave_gemini_aqui
   GOOGLE_SHEETS_SPREADSHEET_ID=id_da_sua_planilha_aqui

   # Opcional: sobrescrever a aba de destino no Sheets (padrão: 'Lab-Greias'):
   # Use uma aba de testes (ex.: Testes-v1.3) ao validar localmente sem sujar o Looker Studio.
   # GOOGLE_SHEETS_TAB_NAME=Lab-Greias

   # Opcional: modelos por agente, trava de lote ou URL base de evidências:
   # PO_MODEL=gemini-3.1-flash-lite
   # SM_MODEL=gemini-3.5-flash-lite
   # DEV_MODEL=gemini-3.6-flash
   # GEMINI_MODEL=gemini-3-flash-preview
   # MAX_BATCH_RUNS=19
   # EVIDENCE_BASE_URL=https://github.com/pbruzaca-qa/lab-greias/blob/main/docs/evidence
   ```

3. **Adicione sua chave de Service Account** como `credentials.json` na raiz do projeto (`.env` e `credentials.json` já estão ignorados no `.gitignore`).

4. **Valide sintaxe e execute os testes unitários offline (zero gasto de cota):**
   ```bash
   npm run check
   npm test
   ```
   *(No Windows PowerShell, utilize `npm.cmd run check` e `npm.cmd test`.)*

---

## Exemplos de Uso

- **Execução exploratória única (`15%` de margem de falha por agente):**
  ```bash
  node index.js
  ```
- **Lote exploratório (`8` execuções com intervalo de `65s`):**
  ```bash
  node index.js exploratory:8 65
  ```
- **Forçar lote acima de `MAX_BATCH_RUNS` (`--force`):**
  ```bash
  node index.js exploratory:25 65 --force
  ```
- **Cenário determinístico único (`PAY-001` a `PAY-011`):**
  ```bash
  node index.js PAY-004
  ```
- **Faixa de cenários com intervalo de `65s`:**
  ```bash
  node index.js PAY-006..PAY-011 65
  ```
- **Lista específica de cenários:**
  ```bash
  node index.js PAY-004,PAY-009 65
  ```
- **Suíte determinística completa (`PAY-001` até `PAY-011`):**
  ```bash
  node index.js all 65
  ```

---

## Estrutura do Repositório e Artefatos de QA

- [`index.js`](./index.js) — Entrypoint CLI e re-exportações públicas compatíveis (`v1.3.0`)
- [`src/`](./src) — Núcleo modular do orquestrador:
  - [`src/config.js`](./src/config.js) — Caminho raiz, modelos Gemini, matriz `CONDITIONS` e constantes
  - [`src/oracles.js`](./src/oracles.js) — Test Oracles determinísticos em JS e `classifyExecutionMetrics`
  - [`src/reporters.js`](./src/reporters.js) — Timestamp em São Paulo, gerador de `run_id` e escrita incremental de evidências
  - [`src/sheets.js`](./src/sheets.js) — Integração Google Sheets (`A:O`) com isolamento via `GOOGLE_SHEETS_TAB_NAME`
  - [`src/agents.js`](./src/agents.js) — Pipeline sequencial multiagente (`Pênfredo → Dino → Ênio`)
  - [`src/cli.js`](./src/cli.js) — Parsers de CLI, trava de lote e loop de suíte
- [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) — CI no GitHub Actions com verificação de sintaxe e testes offline
- [`tests/oracle.test.js`](./tests/oracle.test.js) — Testes unitários offline (`node:test`) cobrindo Oracles, classificação, CLI, escrita incremental e aba do Sheets
- [`prompts/`](./prompts) — Prompts de sistema dos agentes (`penfredo_po.txt`, `dino_sm.txt`, `enio_dev.txt`)
- [`docs/test-cases/test-cases-catalog.md`](./docs/test-cases/test-cases-catalog.md) — Matriz rastreável (`PAY-001`–`PAY-011`), regras exploratórias e resultados da campanha de `100` execuções (`v1.1.0`)
- [`docs/bugs/bugs-log.md`](./docs/bugs/bugs-log.md) — Log central de auditoria de QA separando falhas controladas do `BUG-PAY-001` e achados dos Test Oracles
- [`docs/bugs/BUG-PAY-001.md`](./docs/bugs/BUG-PAY-001.md) — Relatório detalhado do defeito de concorrência sob `race_condition`
- [`docs/evidence/`](./docs/evidence) — Relatórios Markdown gerados por execução (`32` arquivos `.md`) referenciados diretamente pelo Looker Studio
- [`docs/assets/looker-studio-dashboard.png`](./docs/assets/looker-studio-dashboard.png) — Captura de prévia do [Dashboard no Looker Studio](https://datastudio.google.com/s/tE15i_iLrFY)

---

## Licença

Este projeto está licenciado sob a **GNU General Public License v3.0 (GPLv3)** — consulte [`LICENSE`](./LICENSE) para mais detalhes.